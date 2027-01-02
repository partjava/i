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

/** 仅由 scripts/isolated-regression.py 启动，要求一次性空库和独立 Redis。 */
class IsolatedRegressionIT {
    private static String required(String key) {
        String value = System.getenv(key);
        assertNotNull(value, key);
        assertFalse(value.isBlank(), key);
        return value;
    }

    @Test void regression() throws Exception {
        String directory = required("QA14_DIR");
        assertTrue(directory.matches("/tmp/partjava-it-[a-zA-Z0-9_-]+"));
        var ds = new DriverManagerDataSource("jdbc:mysql://127.0.0.1:" + Integer.parseInt(required("QA14_PORT"))
                + "/qa14?useSSL=false&allowPublicKeyRetrieval=true&sessionVariables=innodb_lock_wait_timeout=1",
                "qa14", required("QA14_DB_PASSWORD"));
        var db = new JdbcTemplate(ds);
        assertEquals(System.getenv("QA14_DIR")+"/db/",db.queryForObject("select @@datadir",String.class));
        assertEquals(0, db.queryForObject(
                "select count(*) from information_schema.tables where table_schema=database()", Integer.class),
                "必须使用空的隔离库");
        db.execute("create table notes(id int primary key, content text, author_id BIGINT, is_public BOOLEAN, updated_at timestamp on update current_timestamp)");
        for (int i = 0; i < 50; i++) {
            db.update("insert into notes(id,content,updated_at) values(?, '学习 Java', '2020-01-01')", i);
        }
        db.execute("""
                CREATE TABLE users(id INT PRIMARY KEY, username VARCHAR(80), name VARCHAR(80),
                email VARCHAR(120), password VARCHAR(120), role VARCHAR(16), status VARCHAR(16),
                created_at DATETIME, updated_at DATETIME, bio TEXT, location TEXT, website TEXT,
                github TEXT, image TEXT, avatar TEXT)
                """);
        db.update("""
                INSERT INTO users(id,username,role,status) VALUES
                (7,'qa-free','USER','ACTIVE'),(8,'qa-member','USER','ACTIVE'),
                (9,'qa-owner','OWNER','ACTIVE'),(10,'qa-founder','USER','ACTIVE')
                """);
        db.execute("CREATE TABLE note_likes(note_id INT, user_id INT)");
        db.execute("CREATE TABLE note_bookmarks(note_id INT, user_id INT)");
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
        words.fillMissing();
        assertEquals(1, ReflectionTestUtils.getField(words, "idleRounds"));
        db.update("UPDATE notes SET word_count=NULL WHERE id=1");
        words.fillMissing();
        assertNull(db.queryForObject("SELECT word_count FROM notes WHERE id=1", Integer.class));
        ReflectionTestUtils.setField(words, "nextProbe", System.nanoTime()-1);
        words.fillMissing();
        assertEquals(3, db.queryForObject("SELECT word_count FROM notes WHERE id=1", Integer.class));
        assertEquals(0, ReflectionTestUtils.getField(words, "idleRounds"));
        System.out.println("QA backoff and recovery ok");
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
        vc.batchAddLessons(999L, Map.of("lessons", List.of(
                Map.of("bvid","BV3456789101","title","qa3","durationText","1:12:03"),
                Map.of("bvid","BV4567891012","title","qa4","durationText","02:09"))));
        var preview = vc.listPublishedCourses().getData().stream()
                .filter(row -> "qa999".equals(row.get("slug"))).findFirst().orElseThrow();
        assertEquals(4, preview.get("lessonCount"));
        assertEquals(3, ((List<?>) preview.get("previewLessons")).size());
        assertEquals("1:14:12", preview.get("totalDurationText"));
        db.execute("create table qa_block(id bigint primary key,foreign key(id) references video_courses(id))");
        db.update("insert into qa_block values(999)");
        assertThrows(org.springframework.dao.DataAccessException.class,()->vc.deleteCourse(999L));
        assertEquals(4,db.queryForObject("select count(*) from video_lessons where course_id=999",Integer.class));
        db.execute("drop table qa_block");
        vc.deleteCourse(999L);
        assertEquals(0,db.queryForObject("select count(*) from video_lessons where course_id=999",Integer.class));
        System.out.println("QA video ok");
        var factory=new com.baomidou.mybatisplus.extension.spring.MybatisSqlSessionFactoryBean();
        factory.setDataSource(ds);
        var conf=new com.baomidou.mybatisplus.core.MybatisConfiguration();
        conf.addMapper(CustomCourseMapper.class);
        conf.addMapper(CustomCourseChapterMapper.class);
        conf.addMapper(UserMapper.class);
        conf.addMapper(NoteMapper.class);
        conf.addMapper(UserChallengeRecordMapper.class);
        conf.addMapper(ChallengeSubmissionMapper.class);
        factory.setConfiguration(conf);
        var session=new org.mybatis.spring.SqlSessionTemplate(factory.getObject());
        verifyMembership(db, tx, session.getMapper(UserMapper.class));
        verifySorting(db, session.getMapper(NoteMapper.class));
        verifyChapters(db, tx, session);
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
        String folder = required("QA14_DIR");
        assertTrue(folder.matches("/tmp/partjava-it-[a-zA-Z0-9_-]+"));
        var config = new org.springframework.data.redis.connection.RedisStandaloneConfiguration(
                "127.0.0.1", Integer.parseInt(required("QA14_REDIS_PORT")));
        config.setPassword(required("QA14_REDIS_PASSWORD"));
        var conn = new LettuceConnectionFactory(config);
        conn.afterPropertiesSet();
        try {
            var redis=new StringRedisTemplate(conn);
            try (var connection = conn.getConnection()) {
                var settings = connection.serverCommands().getConfig("dir");
                assertEquals(folder, settings.getProperty("dir"));
            }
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

    private void verifyChapters(JdbcTemplate db, DataSourceTransactionManager tx,
                                org.mybatis.spring.SqlSessionTemplate session) throws Exception {
        db.update("INSERT INTO custom_courses(id,slug,title,author_id) VALUES(321,'parallel','qa',10)");
        var service = new CustomCourseServiceImpl(session.getMapper(CustomCourseMapper.class),
                session.getMapper(CustomCourseChapterMapper.class), null, null);
        var proxy = new org.springframework.aop.framework.ProxyFactory(service);
        proxy.addAdvice(new TransactionInterceptor(tx, new AnnotationTransactionAttributeSource()));
        var courses = (CustomCourseService) proxy.getProxy();
        try (var pool = Executors.newFixedThreadPool(4)) {
            List<Callable<Map<String,Object>>> calls = new ArrayList<>();
            for (int i = 0; i < 6; i++) {
                String id = UUID.randomUUID().toString();
                Callable<Map<String,Object>> call = () -> courses.createChapter(321L, 10, false,
                        Map.of("title", "same", "requestId", id));
                calls.add(call);
                calls.add(call);
            }
            var results = pool.invokeAll(calls);
            for (int i=0; i<results.size(); i+=2) {
                assertEquals(results.get(i).get().get("id"), results.get(i+1).get().get("id"));
            }
        }
        assertEquals(6, db.queryForObject("SELECT COUNT(*) FROM custom_course_chapters WHERE course_id=321", Integer.class));
        assertEquals(6, db.queryForObject("SELECT COUNT(DISTINCT sort_order) FROM custom_course_chapters WHERE course_id=321", Integer.class));
        assertEquals(6, db.queryForObject("SELECT COUNT(DISTINCT slug) FROM custom_course_chapters WHERE course_id=321", Integer.class));
    }

    private void verifySorting(JdbcTemplate db, NoteMapper notes) {
        db.execute("""
                ALTER TABLE notes ADD subcategory VARCHAR(50), ADD tags JSON
                """);
        db.update("UPDATE notes SET is_public=1, author_id=8, tags=JSON_ARRAY('qa')");
        db.update("INSERT INTO note_likes VALUES(1,8),(1,9),(2,7)");
        db.update("INSERT INTO note_bookmarks VALUES(3,8),(3,9)");
        for (boolean likes : List.of(true, false)) {
            var query = new com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper<com.partjava.entity.Note>()
                    .eq(com.partjava.entity.Note::getAuthorId, 8L)
                    .last("ORDER BY amount DESC, id DESC LIMIT 3");
            var rows = notes.rankedCatalog(query, likes);
            assertEquals(3, rows.size());
            assertEquals(likes ? 1L : 3L, rows.getFirst().getId().longValue());
            assertEquals(List.of("qa"), rows.getFirst().getTags());
        }
        db.execute("CREATE TABLE qa_digits(n INT PRIMARY KEY)");
        db.update("INSERT INTO qa_digits VALUES (0),(1),(2),(3),(4),(5),(6),(7),(8),(9)");
        db.update("""
                INSERT INTO notes(id,author_id,is_public,updated_at)
                WITH RECURSIVE seq(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM seq WHERE n<500)
                SELECT 1000+10*seq.n+d.n,8,1,NOW() FROM seq JOIN qa_digits d
                """);
        db.update("""
                UPDATE notes SET title=CONCAT('学习笔记-',id),category='计算机',technology='Java',
                subcategory='基础',tags=JSON_ARRAY('qa','Java'),content=REPEAT('学习',256)
                """);
        db.execute("ANALYZE TABLE notes");
        for (String table : List.of("note_likes", "note_bookmarks")) {
            db.update("INSERT INTO " + table + " SELECT id, x.n FROM notes JOIN qa_digits x ON x.n <= MOD(id,10)");
            db.execute("ANALYZE TABLE " + table);
            String columns = "notes.id,notes.title,notes.category,notes.technology,notes.subcategory,notes.tags,"
                    + "notes.is_public,notes.author_id,notes.parent_id,notes.sort_order,notes.is_pinned,notes.created_at,notes.updated_at";
            String count = "(SELECT COUNT(*) FROM " + table + " i WHERE i.note_id=notes.id)";
            String legacy = "SELECT " + columns + " FROM notes WHERE author_id=8 ORDER BY is_pinned DESC, "
                    + count + " DESC, updated_at DESC,id DESC LIMIT 20";
            String ranked = "SELECT " + columns + " FROM notes JOIN (SELECT id,is_pinned,updated_at,"
                    + count + " AS amount FROM notes WHERE author_id=8 ORDER BY is_pinned DESC,amount DESC,updated_at DESC,id DESC LIMIT 20) p"
                    + " ON p.id=notes.id ORDER BY p.is_pinned DESC,p.amount DESC,p.updated_at DESC,p.id DESC";
            assertEquals(db.queryForList(legacy).stream().map(row -> row.get("id")).toList(),
                    db.queryForList(ranked).stream().map(row -> row.get("id")).toList());
            System.out.println("QA " + table + " plan " + db.queryForList("EXPLAIN " + ranked));
            long[][] times = new long[2][7];
            for (int i=0; i<7; i++) {
                for (int j=0; j<2; j++) {
                    int variant = (i+j)%2;
                    long begin = System.nanoTime();
                    db.queryForList(variant == 0 ? legacy : ranked);
                    times[variant][i] = System.nanoTime()-begin;
                }
            }
            for (long[] series : times) Arrays.sort(series);
            System.out.println("QA " + table + " legacy/new median us " + times[0][3]/1000 + "/" + times[1][3]/1000);
        }
    }

    private void verifyMembership(JdbcTemplate db, DataSourceTransactionManager tx, UserMapper users) throws Exception {
        db.update("UPDATE users SET vip=1, vip_level=IF(id=8,2,3) WHERE id IN (8,10)");
        db.update("INSERT INTO admin_applications(id,user_id) VALUES(101,10)");
        var proxy = new org.springframework.aop.framework.ProxyFactory(
                new com.partjava.controller.admin.AdminOfficialController(users,db,null));
        proxy.addAdvice(new TransactionInterceptor(tx,new AnnotationTransactionAttributeSource()));
        var officials = (com.partjava.controller.admin.AdminOfficialController) proxy.getProxy();
        var start = new CyclicBarrier(2);
        try (var pool = Executors.newFixedThreadPool(2)) {
            Callable<Boolean> approve = () -> {
                signIn("qa-owner");
                try {
                    start.await(10, TimeUnit.SECONDS);
                    officials.approveOfficialApplication(101L, null);
                    return true;
                } catch (IllegalArgumentException alreadyReviewed) {
                    return false;
                } finally {
                    org.springframework.security.core.context.SecurityContextHolder.clearContext();
                }
            };
            var attempts = pool.invokeAll(List.of(approve, approve));
            assertNotEquals(attempts.get(0).get(), attempts.get(1).get());
        }
        assertEquals("ADMIN", users.selectById(10).getRole());
        officials.revokeOfficialAdmin(10L);
        assertEquals(3, com.partjava.common.util.VipAccessUtils.getEffectiveVipLevel(users.selectById(10)));
        assertEquals(99, com.partjava.common.util.VipAccessUtils.getEffectiveVipLevel(users.selectById(9)));
        assertEquals(2, com.partjava.common.util.VipAccessUtils.getEffectiveVipLevel(users.selectById(8)));
        db.update("UPDATE users SET bio='unchanged', vip_expire_time=DATE_ADD(NOW(),INTERVAL 5 DAY) WHERE id=8");
        var originalExpiry = users.selectById(8).getVipExpireTime();
        var admin = new com.partjava.controller.admin.AdminUserController(users,null);
        var request = new com.partjava.controller.admin.AdminUserController.UpdateUserRoleReq();
        try {
            signIn("qa-owner");
            for (String role : List.of("ADMIN", "USER")) {
                request.setRole(role);
                admin.updateUserRoleAndStatus(8, request);
                var account = users.selectById(8);
                assertEquals(role, account.getRole());
                assertEquals(2, account.getVipLevel());
                assertEquals(originalExpiry, account.getVipExpireTime());
                assertEquals("unchanged", account.getBio());
            }
            db.update("UPDATE users SET vip_expire_time=DATE_SUB(NOW(),INTERVAL 1 DAY) WHERE id=10");
            assertEquals(0, com.partjava.common.util.VipAccessUtils.getEffectiveVipLevel(users.selectById(10)));
            officials.appointOfficialAdmin(10L);
            assertEquals(99, com.partjava.common.util.VipAccessUtils.getEffectiveVipLevel(users.selectById(10)));
            assertEquals(false, officials.revokeOfficialAdmin(10L).getData().get("retainedPermanentVip"));
            assertEquals(0, com.partjava.common.util.VipAccessUtils.getEffectiveVipLevel(users.selectById(10)));
        } finally {
            org.springframework.security.core.context.SecurityContextHolder.clearContext();
        }
        db.execute("CREATE TABLE user_profiles(user_id INT PRIMARY KEY)");
        db.execute("CREATE TABLE learning_stats(id INT PRIMARY KEY, user_id INT)");
        db.execute("CREATE TABLE user_achievements(user_id INT,achievement_id INT,title TEXT,description TEXT,earned_at DATETIME)");
        db.execute("ALTER TABLE notes ADD title VARCHAR(100), ADD category VARCHAR(50), ADD technology VARCHAR(50), ADD created_at DATETIME");
        db.execute("CREATE TABLE study_sessions(id INT PRIMARY KEY,user_id INT,created_at DATETIME)");
        db.update("""
                INSERT INTO study_sessions WITH RECURSIVE seq(n) AS
                (SELECT 1 UNION ALL SELECT n+1 FROM seq WHERE n<405)
                SELECT n, IF(n=405,7,8), NOW() FROM seq
                """);
        var mapper = new ObjectMapper().findAndRegisterModules();
        var api = new com.partjava.controller.UserController(users, db, null, mapper);
        try {
            signIn("qa-free");
            assertEquals(403, api.exportData().getStatusCode().value());
            signIn("qa-member");
            var buffer = new java.io.ByteArrayOutputStream();
            var response = api.exportData();
            assertEquals(200, response.getStatusCode().value());
            Objects.requireNonNull(response.getBody()).writeTo(buffer);
            var archive = mapper.readTree(buffer.toByteArray());
            var sessions = archive.get("studySessions");
            assertEquals(404, archive.path("summary").path("totalStudySessions").asInt());
            assertEquals(8, archive.path("user").path("id").asInt());
            signIn("qa-owner");
            assertEquals(200, api.exportData().getStatusCode().value());
            System.out.println("QA membership and full archive ok");
            assertEquals(404, sessions.size());
            assertEquals(404, sessions.get(0).get("id").asInt());
            assertEquals(1, sessions.get(403).get("id").asInt());
        } finally {
            org.springframework.security.core.context.SecurityContextHolder.clearContext();
        }
    }

    private static void signIn(String name) {
        org.springframework.security.core.context.SecurityContextHolder.getContext().setAuthentication(
                new org.springframework.security.authentication.UsernamePasswordAuthenticationToken(name, null,
                        List.of(new org.springframework.security.core.authority.SimpleGrantedAuthority(
                                "qa-owner".equals(name) ? "ROLE_OWNER" : "ROLE_USER"))));
    }
}
