package com.partjava.service;

import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** 与阅读卡片一致：去掉 Markdown 标记和代码块，再统计汉字及英文词。 */
@Component
public class NoteWordCounts {
    private static final Pattern WORD = Pattern.compile("[一-龥]|[a-zA-Z0-9_]+");
    private final JdbcTemplate jdbc;
    private final boolean readOnly;

    public NoteWordCounts(JdbcTemplate jdbc, @Value("${spring.datasource.hikari.read-only:false}") boolean readOnly) {
        this.jdbc = jdbc;
        this.readOnly = readOnly;
    }

    public static int count(String content) {
        if (content == null || content.isBlank()) return 0;
        String plain = content.replaceAll("(?s)```.*?```", " ")
                .replaceAll("`([^`]+)`", "$1")
                .replaceAll("!\\[.*?\\]\\(.*?\\)", " ")
                .replaceAll("\\[([^\\]]+)\\]\\([^)]+\\)", "$1")
                .replaceAll("\\[\\[([^\\]]+)\\]\\]", "$1")
                .replaceAll("(?m)^#{1,6}\\s+", "")
                .replaceAll("\\*\\*([^*]+)\\*\\*", "$1")
                .replaceAll("\\*([^*]+)\\*", "$1")
                .replaceAll("(?m)^(?:>|[-*+]|\\d+\\.)\\s+", "");
        var matches = WORD.matcher(plain);
        int words = 0;
        while (matches.find()) words++;
        return words;
    }

    // 旧笔记按小批次补齐，避免启动时全表读取正文。正文被并发修改时由保存路径计算。
    private int idleRounds;
    private long nextProbe;

    private void deferProbe() {
        idleRounds = Math.min(7, idleRounds + 1);
        nextProbe = System.nanoTime() + java.util.concurrent.TimeUnit.SECONDS.toNanos(Math.min(3600, 30L << idleRounds));
    }

    @Scheduled(initialDelay = 60000, fixedDelay = 30000)
    public void fillMissing() {
        if (readOnly || (idleRounds > 0 && System.nanoTime() - nextProbe < 0)) return;
        Integer exists = jdbc.queryForObject("""
                SELECT COUNT(*) FROM information_schema.columns
                WHERE table_schema=DATABASE() AND table_name='notes' AND column_name='word_count'
                """, Integer.class);
        if (exists == null || exists == 0) { deferProbe(); return; }
        var rows = jdbc.queryForList("SELECT id, content FROM notes WHERE word_count IS NULL ORDER BY id LIMIT 32");
        if (rows.isEmpty()) { deferProbe(); return; }
        idleRounds = 0;
        for (var row : rows) {
            jdbc.update("UPDATE notes SET word_count=?, updated_at=updated_at WHERE id=? AND word_count IS NULL AND BINARY content <=> BINARY ?",
                    count((String) row.get("content")), row.get("id"), row.get("content"));
        }
    }
}
