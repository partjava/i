package com.partjava.service.impl;

import com.partjava.config.*;
import com.partjava.controller.VideoCourseController;
import com.partjava.dto.JudgementResult;
import com.partjava.entity.ChallengeDetail;
import com.partjava.repository.*;
import com.partjava.service.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.*;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.interceptor.*;
import org.springframework.transaction.annotation.AnnotationTransactionAttributeSource;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.data.redis.connection.lettuce.LettuceConnectionFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

/**
 * 显式运行 -Dtest=IsolatedRegressionIT。仅使用一次性空库 qa14（127.0.0.1:13318，
 * 端口可用 QA14_PORT 指定，数据路径 QA14_DIR/db，用户 qa14，密码由 QA14_DB_PASSWORD 注入）和独立 Redis 16388。
 * 默认测试不访问这些服务。数据库由启动测试的进程负责销毁。
 */
class IsolatedRegressionIT {
    @Test void regression() throws Exception {
        var ds = new DriverManagerDataSource("jdbc:mysql://127.0.0.1:" + Integer.parseInt(System.getenv().getOrDefault("QA14_PORT", "13318")) + "/qa14?useSSL=false&allowPublicKeyRetrieval=true&sessionVariables=innodb_lock_wait_timeout=1","qa14",System.getenv("QA14_DB_PASSWORD"));
        var db = new JdbcTemplate(ds);
        assertEquals(System.getenv("QA14_DIR")+"/db/",db.queryForObject("select @@datadir",String.class));
        assertEquals(0, db.queryForObject(
                "select count(*) from information_schema.tables where table_schema=database()", Integer.class),
                "必须使用空的隔离库");
        db.execute("create table notes(id int primary key, content text, updated_at timestamp on update current_timestamp)");
        for (int i = 0; i < 50; i++) {
            db.update("insert into notes values(?, '学习 Java', '2020-01-01')", i);
        }
        db.execute("create table users(id int primary key)");
        db.update("insert into users values(7)");
        db.execute("""
                create table star_challenge_records(id bigint auto_increment primary key,
                user_id int, challenge_id int, code_passed bool, best_code text, last_code text,
                quiz_answers json, thinking_score int, thinking_feedback text, completed_at datetime)
                """);
        db.execute("""
                create table challenge_submissions(id int auto_increment primary key, user_id int,
                challenge_id int, code text, language varchar(32), status varchar(32), score int,
                execution_time bigint, error_message text, submitted_at datetime)
                """);
        var tx = new DataSourceTransactionManager(ds);
        var migration = new DatabaseMigrationConfig();
        ReflectionTestUtils.setField(migration,"jdbcTemplate",db);
        migration.migrate();
        migration.migrate();
        var words = new NoteWordCounts(db,false);
        words.fillMissing();
        assertEquals(32,db.queryForObject("select count(word_count) from notes",Integer.class));
        words.fillMissing();
        assertEquals(50,db.queryForObject("select count(*) from notes where word_count=3 and year(updated_at)=2020",Integer.class));
        assertEquals(2,db.queryForObject("select count(*) from information_schema.statistics where table_schema=database() and table_name='notes' and index_name='idx_note_words'",Integer.class));
        System.out.println("QA words ok");
        db.update("insert into study_day_activity values(1,date_sub(date(convert_tz(utc_timestamp(),'+00:00','+08:00')),interval 1 day),0),(1,date_sub(date(convert_tz(utc_timestamp(),'+00:00','+08:00')),interval 9 day),0),(1,date(convert_tz(utc_timestamp(),'+00:00','+08:00')),0)");
        var metrics = new StudyActivityMetrics(db);
        metrics.refresh();
        System.out.println("QA "+metrics.snapshot());
        assertEquals(3L,metrics.snapshot().get("count"));
        assertEquals(1L,metrics.snapshot().get("recent"));
        assertEquals(1L,metrics.snapshot().get("previous"));
        db.update("insert into video_courses(id,slug,title) values(999,'qa999','qa')");
        var proxy = new org.springframework.aop.framework.ProxyFactory(new VideoCourseController(db,null,null,new ObjectMapper()));
        proxy.addAdvice(new TransactionInterceptor(tx,new AnnotationTransactionAttributeSource()));
        var vc=(VideoCourseController)proxy.getProxy();
        var lesson=Map.of("bvid","BV1234567890","title","qa");
        assertThrows(IllegalArgumentException.class,()->vc.batchAddLessons(999L,Map.of("lessons",List.of(lesson,Map.of("title","bad")))));
        assertEquals(0,db.queryForObject("select count(*) from video_lessons where course_id=999",Integer.class));
        vc.batchAddLessons(999L,Map.of("lessons",List.of(lesson,Map.of("bvid","BV2345678910","title","qa2"))));
        db.execute("create table qa_block(id bigint primary key,foreign key(id) references video_courses(id))");
        db.update("insert into qa_block values(999)");
        assertThrows(org.springframework.dao.DataAccessException.class,()->vc.deleteCourse(999L));
        assertEquals(2,db.queryForObject("select count(*) from video_lessons where course_id=999",Integer.class));
        db.execute("drop table qa_block");
        vc.deleteCourse(999L);
        assertEquals(0,db.queryForObject("select count(*) from video_lessons where course_id=999",Integer.class));
        System.out.println("QA video ok");
        var factory=new com.baomidou.mybatisplus.extension.spring.MybatisSqlSessionFactoryBean();
        factory.setDataSource(ds);
        var conf=new com.baomidou.mybatisplus.core.MybatisConfiguration();
        conf.addMapper(UserChallengeRecordMapper.class);
        conf.addMapper(ChallengeSubmissionMapper.class);
        factory.setConfiguration(conf);
        var session=new org.mybatis.spring.SqlSessionTemplate(factory.getObject());
        var details=mock(ChallengeDetailMapper.class);
        when(details.selectById(3)).thenReturn(ChallengeDetail.builder().challengeId(3).testCases(List.of(Map.of("args",List.of(1,2),"expected",3,"function","add"))).build());
        var sandbox=mock(SandboxService.class);
        var judged=new AtomicInteger();
        when(sandbox.evaluateCode(anyString(),anyString(),anyDouble())).thenAnswer(i->{
            assertFalse(TransactionSynchronizationManager.isActualTransactionActive());
            judged.incrementAndGet();
            return new JudgementResult("ACCEPTED","ok",10);
        });
        var events=mock(ApplicationEventPublisher.class);
        var service=new ChallengeServiceImpl(null,details,null,session.getMapper(UserChallengeRecordMapper.class),null,sandbox,events,session.getMapper(ChallengeSubmissionMapper.class));
        service.configureSettlement(tx);
        try(var pool=Executors.newFixedThreadPool(16)){
            Callable<Boolean> submit=()->service.submitCode(7,3,"def add(a,b): return a+b").getSettlementSaved();
            for(var f:pool.invokeAll(Collections.nCopies(48,submit)))assertTrue(f.get());
            assertEquals(1,db.queryForObject("select count(*) from star_challenge_records where code_passed=1",Integer.class));
            verify(events,times(1)).publishEvent(any(com.partjava.event.UserActionEvent.class));
            try(var conn=ds.getConnection()){
                conn.setAutoCommit(false);
                conn.createStatement().executeQuery("select id from users where id=7 for update").close();
                var pending=pool.submit(submit);
                Thread.sleep(1350);
                conn.rollback();
                assertTrue(pending.get());
                conn.createStatement().executeQuery("select id from users where id=7 for update").close();
                assertFalse(pool.submit(submit).get());
                conn.rollback();
            }
            assertEquals(50,judged.get());
            assertEquals(49,db.queryForObject("select count(*) from challenge_submissions",Integer.class));
            System.out.println("QA challenge ok");
        }
    }
    @Test void redis() {
        assertNotNull(System.getenv("QA14_DIR"));
        var conn=new LettuceConnectionFactory("127.0.0.1",16388);
        conn.afterPropertiesSet();
        try {
            var redis=new StringRedisTemplate(conn);
            var a=new AiBudget(redis,"",100);
            var b=new AiBudget(redis,"",100);
            String k=UUID.randomUUID().toString();
            for(int i=0;i<4;i++)assertEquals(Boolean.TRUE,ReflectionTestUtils.invokeMethod(a,"admit",k,"r"+i,10,false));
            assertEquals(Boolean.FALSE,ReflectionTestUtils.invokeMethod(b,"admit",k,"next",10,false));
            ReflectionTestUtils.invokeMethod(a,"admit",k,"r0",0,true);
            assertEquals(Boolean.TRUE,ReflectionTestUtils.invokeMethod(b,"admit",k,"next",10,false));
            assertEquals(4L,redis.opsForZSet().size("partjava:ai:{"+k+"}:active"));
            assertTrue(redis.getExpire("partjava:ai:{"+k+"}:count")>0);
            System.out.println("QA Redis ok");
        } finally {conn.destroy();}
    }
}
