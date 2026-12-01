package com.partjava.config;

import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;

@Slf4j
@Configuration
public class DatabaseMigrationConfig {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @PostConstruct
    public void migrate() {
        log.info("开始执行数据库 DDL 自动迁移...");
        try {
            // 1. 创建 challenge_quizzes 表
            jdbcTemplate.execute("CREATE TABLE IF NOT EXISTS challenge_quizzes (\n" +
                    "  id INT AUTO_INCREMENT PRIMARY KEY,\n" +
                    "  challenge_id VARCHAR(64) NOT NULL,\n" +
                    "  question TEXT NOT NULL,\n" +
                    "  options JSON NOT NULL,\n" +
                    "  correct_index INT NOT NULL,\n" +
                    "  explanation TEXT,\n" +
                    "  INDEX idx_challenge_id (challenge_id)\n" +
                    ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;");
            log.info("challenge_quizzes 表迁移成功");

            // 2. 创建 challenge_drafts 表
            jdbcTemplate.execute("CREATE TABLE IF NOT EXISTS challenge_drafts (\n" +
                    "  id INT AUTO_INCREMENT PRIMARY KEY,\n" +
                    "  user_id INT NOT NULL,\n" +
                    "  stage_id INT NOT NULL,\n" +
                    "  topic_name VARCHAR(100) NOT NULL,\n" +
                    "  subtopic_name VARCHAR(100) NOT NULL,\n" +
                    "  level_title VARCHAR(255) NOT NULL,\n" +
                    "  theory_content TEXT,\n" +
                    "  latex_formulas JSON,\n" +
                    "  starter_code TEXT,\n" +
                    "  solution_code TEXT,\n" +
                    "  quizzes JSON,\n" +
                    "  thinking_question TEXT,\n" +
                    "  ai_prompt TEXT,\n" +
                    "  status VARCHAR(20) DEFAULT 'pending',\n" +
                    "  review_comment TEXT,\n" +
                    "  reviewer_id INT DEFAULT NULL,\n" +
                    "  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,\n" +
                    "  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,\n" +
                    "  INDEX idx_user_id (user_id),\n" +
                    "  INDEX idx_status (status)\n" +
                    ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;");
            log.info("challenge_drafts 表迁移成功");

            // 3. 扩充 user_challenge_records 表
            try {
                jdbcTemplate.execute("ALTER TABLE user_challenge_records ADD COLUMN quiz_answers JSON DEFAULT NULL COMMENT '用户选择题作答选项';");
                log.info("user_challenge_records 扩展 quiz_answers 字段成功");
            } catch (Exception e) {
                log.debug("user_challenge_records quiz_answers 字段可能已存在: {}", e.getMessage());
            }

            // 4. 扩充 users 表
            String[] userColumns = {
                    "ALTER TABLE users ADD COLUMN vip TINYINT(1) DEFAULT 0 COMMENT '是否为VIP: 0=否, 1=是';",
                    "ALTER TABLE users ADD COLUMN vip_level INT DEFAULT 0 COMMENT '会员等级';",
                    "ALTER TABLE users ADD COLUMN vip_expire_time TIMESTAMP NULL DEFAULT NULL COMMENT '会员到期时间';",
                    "ALTER TABLE users ADD COLUMN draft_count INT DEFAULT 0 COMMENT '当月已出题数';",
                    "ALTER TABLE users ADD COLUMN public_profile TINYINT(1) DEFAULT 1 COMMENT '是否公开个人资料: 0=私密, 1=公开';"
            };
            for (String colSql : userColumns) {
                try {
                    jdbcTemplate.execute(colSql);
                } catch (Exception e) {
                    log.debug("users 表字段扩展可能已存在: {}", e.getMessage());
                }
            }
            log.info("users 表字段扩展处理完成");

            // 5. 扩充 comments 表以支持 parent_id 树形自关联
            try {
                jdbcTemplate.execute("ALTER TABLE comments ADD COLUMN parent_id INT DEFAULT NULL COMMENT '父级评论ID';");
                log.info("comments 扩展 parent_id 字段成功");
            } catch (Exception e) {
                log.debug("comments parent_id 字段可能已存在: {}", e.getMessage());
            }

            // 6. 扩充 challenges 表以匹配出题与关卡管理属性
            String[] challengeColumns = {
                    "ALTER TABLE challenges ADD COLUMN topic_name VARCHAR(100) NOT NULL DEFAULT '其它' COMMENT '所属主题';",
                    "ALTER TABLE challenges ADD COLUMN subtopic_name VARCHAR(100) NOT NULL DEFAULT '未分类' COMMENT '所属小节';",
                    "ALTER TABLE challenges ADD COLUMN level_index INT NOT NULL DEFAULT 1 COMMENT '关卡序号';",
                    "ALTER TABLE challenges ADD COLUMN access_level VARCHAR(20) DEFAULT 'member' COMMENT '权限要求';",
                    "ALTER TABLE challenges ADD COLUMN status VARCHAR(20) DEFAULT 'published' COMMENT '发布状态';"
            };
            for (String colSql : challengeColumns) {
                try {
                    jdbcTemplate.execute(colSql);
                } catch (Exception e) {
                    log.debug("challenges 表字段扩展可能已存在: {}", e.getMessage());
                }
            }
            log.info("challenges 表字段扩展处理完成");

            // 7. 修复 users.vip 列类型：varchar → int
            // 先清理非数字旧值（'free'→0），再改列类型
            try {
                jdbcTemplate.execute("UPDATE users SET vip = '0' WHERE vip IS NULL OR vip NOT REGEXP '^[0-9]+$'");
            } catch (Exception e) {
                log.debug("清理 users.vip 脏数据跳过: {}", e.getMessage());
            }
            try {
                jdbcTemplate.execute("ALTER TABLE users MODIFY COLUMN vip INT DEFAULT 0 COMMENT '是否为VIP: 0=否, 1=是'");
                log.info("users.vip 列类型修复为 INT 成功");
            } catch (Exception e) {
                log.debug("users.vip 列类型可能已为 INT: {}", e.getMessage());
            }

            // 8. 移除 challenge_submissions 对旧 challenges 表的错误外键约束
            try {
                jdbcTemplate.execute("ALTER TABLE challenge_submissions DROP FOREIGN KEY challenge_submissions_ibfk_1");
                log.info("challenge_submissions_ibfk_1 外键约束移除成功");
            } catch (Exception e) {
                log.debug("challenge_submissions_ibfk_1 可能已移除: {}", e.getMessage());
            }

            // 9. 补齐 star_challenge_records 与 challenge_submissions 字段
            String[] extraDdls = {
                    "ALTER TABLE star_challenge_records ADD COLUMN best_code LONGTEXT NULL COMMENT '最优代码备份';",
                    "ALTER TABLE star_challenge_records ADD COLUMN last_code LONGTEXT NULL COMMENT '最后一次提交代码';",
                    "ALTER TABLE challenge_submissions MODIFY COLUMN status VARCHAR(64) DEFAULT 'pending' COMMENT '评测状态';",
                    "ALTER TABLE challenge_submissions ADD COLUMN error_message TEXT NULL COMMENT '评测错误信息';"
            };
            for (String ddl : extraDdls) {
                try {
                    jdbcTemplate.execute(ddl);
                } catch (Exception e) {
                    log.debug("挑战记录/提交表迁移跳过: {}", e.getMessage());
                }
            }

            // 10. 创建我的书架 PDF 图书馆相关表（pdf_books / pdf_annotations / pdf_bookmarks）
            jdbcTemplate.execute("CREATE TABLE IF NOT EXISTS pdf_books (\n" +
                    "  id BIGINT AUTO_INCREMENT PRIMARY KEY,\n" +
                    "  user_id INT NOT NULL,\n" +
                    "  title VARCHAR(255) NOT NULL,\n" +
                    "  original_filename VARCHAR(255) NOT NULL,\n" +
                    "  stored_filename VARCHAR(255) NOT NULL,\n" +
                    "  file_size BIGINT NOT NULL DEFAULT 0,\n" +
                    "  page_count INT NOT NULL DEFAULT 1,\n" +
                    "  last_page INT NOT NULL DEFAULT 1,\n" +
                    "  category VARCHAR(64) NOT NULL DEFAULT '未分类',\n" +
                    "  cover_data MEDIUMTEXT NULL,\n" +
                    "  reading_seconds INT NOT NULL DEFAULT 0,\n" +
                    "  last_read_at TIMESTAMP NULL DEFAULT NULL,\n" +
                    "  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,\n" +
                    "  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,\n" +
                    "  INDEX idx_pdf_books_user_updated (user_id, updated_at)\n" +
                    ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;");

            jdbcTemplate.execute("CREATE TABLE IF NOT EXISTS pdf_annotations (\n" +
                    "  id BIGINT AUTO_INCREMENT PRIMARY KEY,\n" +
                    "  book_id BIGINT NOT NULL,\n" +
                    "  user_id INT NOT NULL,\n" +
                    "  page_number INT NOT NULL,\n" +
                    "  type VARCHAR(20) NOT NULL DEFAULT 'pin',\n" +
                    "  x_pct DECIMAL(6,3) NULL,\n" +
                    "  y_pct DECIMAL(6,3) NULL,\n" +
                    "  color VARCHAR(20) NOT NULL DEFAULT 'amber',\n" +
                    "  note_content TEXT NOT NULL,\n" +
                    "  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,\n" +
                    "  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,\n" +
                    "  INDEX idx_pdf_ann_book_page (book_id, page_number),\n" +
                    "  INDEX idx_pdf_ann_user (user_id)\n" +
                    ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;");

            jdbcTemplate.execute("CREATE TABLE IF NOT EXISTS pdf_bookmarks (\n" +
                    "  id BIGINT AUTO_INCREMENT PRIMARY KEY,\n" +
                    "  book_id BIGINT NOT NULL,\n" +
                    "  user_id INT NOT NULL,\n" +
                    "  page_number INT NOT NULL,\n" +
                    "  label VARCHAR(120) DEFAULT '',\n" +
                    "  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,\n" +
                    "  UNIQUE KEY uk_pdf_bm_book_user_page (book_id, user_id, page_number)\n" +
                    ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;");

            String[] pdfExtraCols = {
                    "ALTER TABLE pdf_books ADD COLUMN is_demo TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否为公开演示书籍';",
                    "ALTER TABLE pdf_books ADD COLUMN author VARCHAR(255) NOT NULL DEFAULT '' COMMENT '原作者/开源社区';",
                    "ALTER TABLE pdf_books ADD COLUMN license_note VARCHAR(255) NOT NULL DEFAULT '' COMMENT '开源协议/来源说明';"
            };
            for (String colSql : pdfExtraCols) {
                try {
                    jdbcTemplate.execute(colSql);
                } catch (Exception e) {
                    log.debug("pdf_books 演示扩展字段可能已存在: {}", e.getMessage());
                }
            }
            log.info("pdf_books / pdf_annotations / pdf_bookmarks 表迁移成功");

            // 11. 笔记多章节合集与置顶扩展字段（parent_id / sort_order / is_pinned）
            String[] noteExtraCols = {
                    "ALTER TABLE notes ADD COLUMN parent_id BIGINT NULL DEFAULT NULL COMMENT '父笔记ID（多章节合集）';",
                    "ALTER TABLE notes ADD COLUMN sort_order INT NOT NULL DEFAULT 0 COMMENT '章节排序序号';",
                    "ALTER TABLE notes ADD COLUMN is_pinned TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否置顶';",
                    "CREATE INDEX idx_notes_parent ON notes (parent_id);"
            };
            for (String colSql : noteExtraCols) {
                try {
                    jdbcTemplate.execute(colSql);
                } catch (Exception e) {
                    log.debug("notes 扩展字段/索引可能已存在: {}", e.getMessage());
                }
            }

            // 12. 创建零代码自定义学科、课程及章节表（custom_course_categories / custom_courses / custom_course_chapters）
            jdbcTemplate.execute("CREATE TABLE IF NOT EXISTS custom_course_categories (\n" +
                    "  id BIGINT AUTO_INCREMENT PRIMARY KEY,\n" +
                    "  name VARCHAR(64) NOT NULL UNIQUE,\n" +
                    "  theme_key VARCHAR(32) NOT NULL DEFAULT 'cyan',\n" +
                    "  icon VARCHAR(32) NOT NULL DEFAULT '📚',\n" +
                    "  description VARCHAR(255) NOT NULL DEFAULT '',\n" +
                    "  sort_order INT NOT NULL DEFAULT 10,\n" +
                    "  author_id INT NOT NULL,\n" +
                    "  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,\n" +
                    "  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,\n" +
                    "  INDEX idx_custom_cat_order (sort_order, id)\n" +
                    ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;");

            jdbcTemplate.execute("CREATE TABLE IF NOT EXISTS custom_courses (\n" +
                    "  id BIGINT AUTO_INCREMENT PRIMARY KEY,\n" +
                    "  slug VARCHAR(100) NOT NULL UNIQUE,\n" +
                    "  title VARCHAR(120) NOT NULL,\n" +
                    "  subtitle VARCHAR(160) NOT NULL DEFAULT '',\n" +
                    "  code VARCHAR(16) NOT NULL DEFAULT '新',\n" +
                    "  category VARCHAR(64) NOT NULL DEFAULT '计算机',\n" +
                    "  theme_key VARCHAR(32) NOT NULL DEFAULT 'computer',\n" +
                    "  icon VARCHAR(32) NOT NULL DEFAULT '📘',\n" +
                    "  description TEXT,\n" +
                    "  total_hours INT NOT NULL DEFAULT 10,\n" +
                    "  is_public TINYINT(1) NOT NULL DEFAULT 1,\n" +
                    "  author_id INT NOT NULL,\n" +
                    "  author_name VARCHAR(100) NOT NULL DEFAULT '',\n" +
                    "  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,\n" +
                    "  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,\n" +
                    "  INDEX idx_custom_courses_cat (category, updated_at),\n" +
                    "  INDEX idx_custom_courses_author (author_id)\n" +
                    ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;");

            jdbcTemplate.execute("CREATE TABLE IF NOT EXISTS custom_course_chapters (\n" +
                    "  id BIGINT AUTO_INCREMENT PRIMARY KEY,\n" +
                    "  course_id BIGINT NOT NULL,\n" +
                    "  slug VARCHAR(100) NOT NULL,\n" +
                    "  title VARCHAR(160) NOT NULL,\n" +
                    "  description VARCHAR(255) NOT NULL DEFAULT '',\n" +
                    "  sort_order INT NOT NULL DEFAULT 1,\n" +
                    "  spreads_json LONGTEXT NOT NULL,\n" +
                    "  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,\n" +
                    "  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,\n" +
                    "  UNIQUE KEY uk_course_chapter_slug (course_id, slug),\n" +
                    "  INDEX idx_course_chapter_order (course_id, sort_order)\n" +
                    ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;");
            log.info("custom_courses / custom_course_chapters 表迁移成功");

            log.info("数据库 DDL 自动迁移成功！");
        } catch (Exception e) {
            log.error("数据库 DDL 迁移失败", e);
        }
    }
}
