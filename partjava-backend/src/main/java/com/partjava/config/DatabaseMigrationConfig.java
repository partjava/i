package com.partjava.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.List;
import java.util.Map;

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

            // 13. 创建知识图谱掌握度表（user_knowledge_mastery）
            jdbcTemplate.execute("CREATE TABLE IF NOT EXISTS user_knowledge_mastery (\n" +
                    "  id BIGINT AUTO_INCREMENT PRIMARY KEY,\n" +
                    "  user_id INT NOT NULL,\n" +
                    "  node_id VARCHAR(120) NOT NULL,\n" +
                    "  status VARCHAR(20) NOT NULL DEFAULT 'learning',\n" +
                    "  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,\n" +
                    "  UNIQUE KEY uk_user_kg_node (user_id, node_id),\n" +
                    "  INDEX idx_user_kg_user (user_id)\n" +
                    ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;");
            log.info("user_knowledge_mastery 表迁移成功");

            // 13.5 创建管理端操作审计日志表（admin_audit_logs）
            jdbcTemplate.execute("CREATE TABLE IF NOT EXISTS admin_audit_logs (\n" +
                    "  id BIGINT AUTO_INCREMENT PRIMARY KEY,\n" +
                    "  log_type VARCHAR(16) NOT NULL DEFAULT 'INFO',\n" +
                    "  message VARCHAR(512) NOT NULL,\n" +
                    "  operator VARCHAR(64) NOT NULL DEFAULT '',\n" +
                    "  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,\n" +
                    "  INDEX idx_admin_audit_created (created_at)\n" +
                    ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;");
            log.info("admin_audit_logs 表迁移成功");

            // 14. 幂等种子化 AI 第二曲线公开示范课程
            seedAiAgentEngineeringCourse();

            log.info("数据库 DDL 自动迁移成功！");
        } catch (Exception e) {
            log.error("数据库 DDL 迁移失败", e);
        }
    }

    private void seedAiAgentEngineeringCourse() {
        try {
            Integer existing = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM custom_courses WHERE slug = ?",
                    Integer.class,
                    "ai-native-agent-engineering"
            );
            if (existing != null && existing > 0) {
                return;
            }

            jdbcTemplate.update(
                    "INSERT INTO custom_courses (slug, title, subtitle, code, category, theme_key, icon, description, total_hours, is_public, author_id, author_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    "ai-native-agent-engineering",
                    "AI Native 智能体工程实战",
                    "SECOND CURVE · 从提示词、混合 RAG 到 MCP 与运行体系工程",
                    "Ag",
                    "人工智能",
                    "ai",
                    "🤖",
                    "面向 AI 时代开发者的第二曲线实战课程：结合禾硙 Unolgy 自研四智能体引擎与安全沙箱，系统拆解提示词工程、上下文治理、混合检索 RAG、MCP 协议、Plan-Act-Observe 闭环与 Evals 可观测性。",
                    18,
                    1,
                    1,
                    "禾硙 Unolgy 教研组"
            );

            Long courseId = jdbcTemplate.queryForObject(
                    "SELECT id FROM custom_courses WHERE slug = ? LIMIT 1",
                    Long.class,
                    "ai-native-agent-engineering"
            );
            if (courseId == null) {
                return;
            }

            ObjectMapper mapper = new ObjectMapper();
            List<Map<String, Object>> chapters = List.of(
                    Map.of(
                            "slug", "prompt-structured-output",
                            "title", "第 1 讲：提示词工程与结构化输出",
                            "description", "从指令分层、少样本约束到 JSON Schema 严格结构化解析",
                            "sortOrder", 1,
                            "spreads", List.of(Map.of(
                                    "label", "提示词结构化设计",
                                    "leftMarkdown", "## 指令分层与角色契约\n\n工程级提示词不是灵机一动的“咒语”，而是**可测试、可版本化的接口契约**。通常分为三层：\n\n1. **System 契约层**：定义身份边界、安全护栏与禁止越权规则。\n2. **Context 注入层**：携带当前页面参考资料、检索片段与会话窗口。\n3. **Output Schema 层**：明确输出格式（Markdown 结构或严格 JSON 字段）。\n\n> 在禾硙助手中，系统提示词与页面参考资料严格隔离，防止网页内容反客为主覆盖系统规则。",
                                    "rightMarkdown", "### 结构化输出与容错解析\n\n```python\nfrom pydantic import BaseModel\n\nclass NoteExtraction(BaseModel):\n    title: str\n    category: str\n    tags: list[str]\n    summary: str\n```\n\n- **优先使用结构化字段**：降低下游渲染与持久化失败率\n- **设置正则与括号配对兜底**：处理模型偶发包裹 ```json 的情况"
                            ))
                    ),
                    Map.of(
                            "slug", "context-engineering",
                            "title", "第 2 讲：上下文工程与记忆窗口治理",
                            "description", "按页面隔离记忆、Token 预算裁剪与注入防护实践",
                            "sortOrder", 2,
                            "spreads", List.of(Map.of(
                                    "label", "上下文窗口预算",
                                    "leftMarkdown", "## 从 Prompt 到 Context Engineering\n\n当系统接入多轮历史、页面正文、代码报错和检索切片时，决定智能体上限的不再只是单句提示词，而是**在有限上下文窗口内调度高信噪比信息的能力**。\n\n- **按路由隔离记忆**：学习章节页、挑战刷题页与笔记页各自维护独立会话键\n- **滑动窗口截断**：仅保留最近 N 轮有效问答，过滤失败占位消息",
                                    "rightMarkdown", "### 高效上下文拼装清单\n\n| 层级 | 预算上限 | 治理策略 |\n| --- | --- | --- |\n| System Prompt | ~600 tokens | 固定契约与工具说明 |\n| Page Context | ≤ 12,000 chars | 正文优先 + 代码块保留 |\n| History | 最近 16 条 | 跳过 welcome 与 failed 消息 |\n\n```ts\nconst scopedKey = `${base}:${userScope}:${pathname}`;\n```"
                            ))
                    ),
                    Map.of(
                            "slug", "rag-hybrid-retrieval",
                            "title", "第 3 讲：RAG 与特征哈希混合检索实战",
                            "description", "FNV-1a 稀疏特征哈希、余弦相似度与端云协同检索架构",
                            "sortOrder", 3,
                            "spreads", List.of(Map.of(
                                    "label", "混合检索架构",
                                    "leftMarkdown", "## 为什么需要轻量混合 RAG\n\n纯大模型记忆容易产生**课程目录幻觉**（编造不存在的站内路径）。通过构建静态轻量向量索引：\n\n1. 对站内 460+ 课程章节做标题、关键词与摘要切片。\n2. 采用 **FNV-1a 特征哈希 + n-gram** 生成确定性向量，无需外部向量库即可毫秒级召回。\n3. 结合路径关键词精确加权，返回可点击直达的站内胶囊。",
                                    "rightMarkdown", "### 余弦检索核心计算\n\n$$\\text{sim}(q, d) = \\frac{q \\cdot d}{\\|q\\|\\|d\\|}$$\n\n```python\ndef fnv1a_32(token: str) -> int:\n    h = 0x811C9DC5\n    for b in token.encode('utf-8'):\n        h = ((h ^ b) * 0x01000193) & 0xFFFFFFFF\n    return h\n```\n\n- 零外部重依赖即可实现端侧与服务端双备份语义检索"
                            ))
                    ),
                    Map.of(
                            "slug", "function-calling-mcp",
                            "title", "第 4 讲：Function Calling 与 MCP 工具协议",
                            "description", "标准化工具 Schema 声明、参数校验与 Model Context Protocol 服务暴露",
                            "sortOrder", 4,
                            "spreads", List.of(Map.of(
                                    "label", "工具调用与 MCP 协议",
                                    "leftMarkdown", "## 从私有插件到开放 MCP 标准\n\nFunction Calling 让模型具备调用外部能力的手脚，而 **MCP（Model Context Protocol，2024）** 则把工具、资源与上下文接入标准化。\n\n在 `partjava-ai/mcp_server.py` 中，站内领航、联网检索、自动写笔记与 3D 奶牛猫神态控制被统一封装为标准工具，既供内部智能体调用，也可被外部 MCP 客户端复用。",
                                    "rightMarkdown", "### 工具 Schema 设计原则\n\n```python\n@mcp.tool()\ndef set_companion_state(mood: str, action: str) -> dict:\n    \"\"\"控制 3D 伴侣『禾硙』神态与动作\"\"\"\n    return {\"mood\": mood, \"action\": action}\n```\n\n1. **描述必须明确触发边界**（何时调用 / 何时不调用）\n2. **返回值结构化且精简**，避免冗长 HTML 撑爆上下文"
                            ))
                    ),
                    Map.of(
                            "slug", "multi-agent-orchestration",
                            "title", "第 5 讲：多智能体与 Plan-Act-Observe 决策循环",
                            "description", "自主规划、工具执行轨迹透明化与流式 SSE 增量推送",
                            "sortOrder", 5,
                            "spreads", List.of(Map.of(
                                    "label", "ReAct 与决策闭环",
                                    "leftMarkdown", "## Plan → Act → Observe 自主闭环\n\n单一静态问答无法解决复杂学习需求。结合 **ReAct** 思想：\n\n- **Plan**：路由判断需要检索课程、联网查新还是控制 3D 舞台\n- **Act**：并发或按序触发工具调用，并将中间状态通过 SSE `tool_call` 事件实时推送前端\n- **Observe**：基于工具返回的真实观测证据生成最终回答，杜绝空口编造",
                                    "rightMarkdown", "### SSE 真流式事件契约\n\n```text\nevent: token\ndata: {\"text\": \"一步步推导...\"}\n\nevent: done\ndata: {\"reply\": \"...\", \"conversationId\": 42}\n```\n\n- Java 21 虚拟线程承载长连接，客户端断连立即释放资源\n- 前端按页面隔离归档历史，并实时渲染透明执行轨迹"
                            ))
                    ),
                    Map.of(
                            "slug", "evals-harness-security",
                            "title", "第 6 讲：Evals 可观测性、AI 安全与沙箱运行体系工程",
                            "description", "自动评测回归、提示词注入防线与 Docker 隔离代码评测沙箱",
                            "sortOrder", 6,
                            "spreads", List.of(Map.of(
                                    "label", "评测与运行体系（Harness）",
                                    "leftMarkdown", "## 智能体工程的真正护城河\n\nDemo 跑通只完成 20%，**运行体系工程（Harness Engineering）** 决定产品能否稳定上线：\n\n1. **Evals 回归集**：覆盖工具路由准确率、RAG 溯源保真度与 JSON 合规率。\n2. **防提示词注入**：把用户代码与页面正文的不可信输入包在隔离区。\n3. **最小权限执行**：代码运行全部进入受限安全沙箱，限制网络、CPU 与内存。",
                                    "rightMarkdown", "### 禾硙安全沙箱防线\n\n- **隐藏用例判卷**：服务端保存 4 组隐藏测试用例，防客户端伪造分数\n- **流式防乱码与断连保护**：按 Unicode 码点切分兜底文本，拒绝异常断连污染数据库\n\n> 把 CS 底层（OS 隔离、并发、网络协议）与 AI 工程结合，正是开发者不可替代的核心杠杆。"
                            ))
                    )
            );

            for (Map<String, Object> ch : chapters) {
                String spreadsJson = mapper.writeValueAsString(ch.get("spreads"));
                jdbcTemplate.update(
                        "INSERT INTO custom_course_chapters (course_id, slug, title, description, sort_order, spreads_json) VALUES (?, ?, ?, ?, ?, ?)",
                        courseId,
                        ch.get("slug"),
                        ch.get("title"),
                        ch.get("description"),
                        ch.get("sortOrder"),
                        spreadsJson
                );
            }
            log.info("已幂等种子化示范课程 ai-native-agent-engineering（6 讲）");
        } catch (Exception e) {
            log.warn("种子化示范课程 ai-native-agent-engineering 跳过或失败: {}", e.getMessage());
        }
    }
}
