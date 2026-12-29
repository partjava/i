# AI 服务运行与验证

Next.js、Java 和 FastAPI 从环境读取同一 AI_INTERNAL_TOKEN。仅在可信网络内转发内部凭据，跨机使用加密传输。未配置时 Python 仅接受本机基础请求，会员请求由 TypeScript 执行。MCP 使用独立的 stdio 入口。

## 配额

Java 的聊天和助手接口共用 Redis，按登录用户 ID 或匿名来源计数。三端配置一致后，在 Next.js 设置 AI_SHARED_BUDGET=1 启用共享准入。每个主体每分钟 30 次，同时最多 4 个请求。AI_INPUT_UNITS_PER_MINUTE 默认 2097152 字节，是输入预算，与供应商计费 Token 分开。Redis 异常时 Java 使用进程内窗口。网关连接失败时保留本地并发和中间件限流。异常退出的占用在 255 秒后过期。

TRUSTED_PROXY_HOPS 默认 1。入口代理必须覆盖客户端转发头并限制源站访问。直连设为 0，多层代理按受控跳数设置。AI_METRICS=1 输出请求标识、耗时和字节数，不记录正文。NEXT_PUBLIC_RENDER_METRICS=1 在构建时启用 WebGL 采样。

## 验证

课程变更后运行 npm run rag:index，再运行 npm run rag:check 和 npm run stats:sync。全局 IDF 依赖所有文档，输入变化时重算权重。npm run build 包含预处理、编译和 standalone 资源组装。仅验证编译可运行 npm run build:compile。挑战提交的反向代理读取超时应大于 180 秒，前端等待 240 秒。停止等待不保证第三方终止任务。
