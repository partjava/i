"""WSL: PYTHONUTF8=1 python3 -u scripts/isolated-regression.py"""
import contextlib
import os
from pathlib import Path
import secrets
import shutil
import signal
import socket
import subprocess
import tempfile
import time

BACKEND = Path(__file__).resolve().parents[1] / "partjava-backend"
HOST = "127.0.0.1"


def free_port():
    with socket.socket() as sock:
        sock.bind((HOST, 0))
        return sock.getsockname()[1]


def stop(proc):
    if proc.poll() is not None:
        return
    proc.terminate()
    try:
        proc.wait(timeout=25)
    except subprocess.TimeoutExpired:
        proc.kill()
        proc.wait()


def launch(stack, folder, command, port, env):
    log = stack.enter_context((folder / (Path(command[0]).name + ".log")).open("w"))
    proc = subprocess.Popen(command, cwd=folder, env=env, stdout=log, stderr=log)
    stack.callback(stop, proc)
    for _ in range(300):
        if proc.poll() is not None:
            raise RuntimeError(f"{Path(command[0]).name} 启动失败，退出码 {proc.returncode}")
        try:
            with socket.create_connection((HOST, port), timeout=0.4):
                return proc
        except OSError:
            time.sleep(0.2)
    raise TimeoutError(f"隔离实例启动超时 {port}")


def redis_binary(folder, env):
    installed = shutil.which("redis-server")
    if installed:
        return installed
    print("未安装 Redis，临时提取 Ubuntu 软件包")
    subprocess.run(["apt-get", "-o", "Acquire::Retries=3", "-o", "Acquire::http::Timeout=20", "download", "redis-server", "redis-tools", "libjemalloc2", "liblzf1"],
                   cwd=folder, check=True, timeout=240)
    for deb in folder.glob("*.deb"):
        subprocess.run(["dpkg-deb", "-x", str(deb), str(folder)], check=True)
    env["LD_LIBRARY_PATH"] = ":".join(str(p) for p in (folder / "usr/lib").glob("*-linux-gnu"))
    return str(folder / "usr/bin/redis-server")


def main():
    if os.geteuid() == 0:
        raise SystemExit("请以 WSL 普通用户运行")
    mysql = shutil.which("mysqld") or "/usr/sbin/mysqld"
    with tempfile.TemporaryDirectory(prefix="partjava-it-", dir="/tmp") as tmp, contextlib.ExitStack() as stack:
        folder = Path(tmp)
        env = {k: v for k, v in os.environ.items() if k in
               {"PATH", "HOME", "LANG", "JAVA_HOME", "USER", "TZ", "MAVEN_HOME"}}
        redis_env = env.copy()
        redis = redis_binary(folder, redis_env)
        db = folder / "db"
        key = secrets.token_hex(32)
        redis_key = secrets.token_hex(32)
        init = folder / "init.sql"
        init.write_text("CREATE DATABASE qa14;\n"
                        f"CREATE USER 'qa14'@'localhost' IDENTIFIED BY '{key}';\n"
                        "GRANT ALL ON qa14.* TO 'qa14'@'localhost';\n"
                        "ALTER USER 'root'@'localhost' ACCOUNT LOCK;\n", encoding="utf-8")
        init.chmod(0o600)
        print("初始化临时 MySQL 与 Redis")
        base = [mysql, "--no-defaults", f"--datadir={db}", f"--log-error={folder}/mysql.err"]
        subprocess.run(base + ["--initialize-insecure"], cwd=folder, env=env, check=True, timeout=120)
        port = free_port()
        mysql_proc = launch(stack, folder, base + [f"--bind-address={HOST}", f"--port={port}",
            "--mysqlx=0", f"--socket={folder}/mysql.sock", f"--pid-file={folder}/mysql.pid",
            f"--init-file={init}"], port, env)
        redis_port = free_port()
        config = folder / "redis.conf"
        config.write_text(f"bind {HOST}\nport {redis_port}\nrequirepass {redis_key}\n"
                          'save ""\nappendonly no\ndaemonize no\n', encoding="utf-8")
        config.chmod(0o600)
        redis_proc = launch(stack, folder, [redis, str(config)], redis_port, redis_env)
        env.update(QA14_DIR=tmp, QA14_PORT=str(port), QA14_DB_PASSWORD=key,
                   QA14_REDIS_PORT=str(redis_port), QA14_REDIS_PASSWORD=redis_key,
                   PARTJAVA_RUN_ONLINECOMPILER_TESTS="false")
        if mysql_proc.poll() is not None or redis_proc.poll() is not None:
            raise RuntimeError("隔离服务已停止")
        print("运行迁移、权限、导出、并发、回滚及 Redis 回归")
        with subprocess.Popen(["mvn", "-B", "-Dtest=IsolatedRegressionIT,AccessAndNotesTest", "test"],
                              env=env, cwd=BACKEND) as tests:
            try:
                code = tests.wait(timeout=900)
            finally:
                stop(tests)
        if code:
            raise SystemExit(code)
    print("隔离回归通过，临时服务和数据已清理")


if __name__ == "__main__":
    def interrupt(*_):
        raise KeyboardInterrupt
    signal.signal(signal.SIGTERM, interrupt)
    signal.signal(signal.SIGHUP, interrupt)
    main()
