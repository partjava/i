package com.partjava.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.partjava.entity.Challenge;
import com.partjava.entity.Note;
import com.partjava.entity.SearchHistory;
import com.partjava.repository.ChallengeMapper;
import com.partjava.repository.NoteMapper;
import com.partjava.repository.SearchHistoryMapper;
import com.partjava.service.SearchService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Slf4j
@Service
public class SearchServiceImpl implements SearchService {

    private final NoteMapper noteMapper;
    private final ChallengeMapper challengeMapper;
    private final SearchHistoryMapper searchHistoryMapper;

    @Autowired
    public SearchServiceImpl(NoteMapper noteMapper,
                             ChallengeMapper challengeMapper,
                             SearchHistoryMapper searchHistoryMapper) {
        this.noteMapper = noteMapper;
        this.challengeMapper = challengeMapper;
        this.searchHistoryMapper = searchHistoryMapper;
    }

    @Override
    @Transactional
    public void remember(Integer userId, String query) {
        if (userId == null || query == null || query.isBlank()) return;
        String term = query.trim();
        searchHistoryMapper.delete(new LambdaQueryWrapper<SearchHistory>()
                .eq(SearchHistory::getUserId, userId).eq(SearchHistory::getQuery, term));
        searchHistoryMapper.insert(SearchHistory.builder().userId(userId).query(term)
                .createdAt(LocalDateTime.now()).build());
        var old = searchHistoryMapper.selectList(new LambdaQueryWrapper<SearchHistory>()
                .select(SearchHistory::getId).eq(SearchHistory::getUserId, userId)
                .orderByDesc(SearchHistory::getCreatedAt, SearchHistory::getId).last("LIMIT 100 OFFSET 10"));
        if (!old.isEmpty()) searchHistoryMapper.deleteBatchIds(old.stream().map(SearchHistory::getId).toList());
    }

    @Override
    public SearchResultResp searchGlobal(Integer userId, String query, int page, int size) {
        if (query == null || query.isBlank()) return new SearchResultResp(List.of(), List.of());
        String cleanQuery = query.trim();
        int limit = Math.min(50, Math.max(1, size));
        String window = "LIMIT " + limit + " OFFSET " + (Math.max(1L,page)-1)*limit;
        var noteQuery = new com.baomidou.mybatisplus.core.conditions.query.QueryWrapper<Note>()
                .select("id", "title", "category", "LEFT(content, 512) AS content")
                .and(q -> q.like("title", cleanQuery).or().like("content", cleanQuery))
                .orderByDesc("updated_at", "id").last(window);
        if (userId != null) {
            noteQuery.and(q -> q.eq("is_public", true).or().eq("author_id", userId));
        } else {
            noteQuery.eq("is_public", true);
        }
        List<Note> notes = noteMapper.selectList(noteQuery);

        // 3. 检索算法宇宙挑战关卡 (模糊匹配标题/主题/子主题)
        List<Challenge> challenges = challengeMapper.selectList(
                new LambdaQueryWrapper<Challenge>()
                        .and(w -> w.like(Challenge::getTitle, cleanQuery)
                                .or().like(Challenge::getTopicName, cleanQuery)
                                .or().like(Challenge::getSubtopicName, cleanQuery))
                        .eq(Challenge::getStatus, "published").orderByDesc(Challenge::getId).last(window)
        );

        return new SearchResultResp(notes, challenges);
    }

    @Override
    public List<SearchHistory> getSearchHistory(Integer userId) {
        return searchHistoryMapper.selectList(
                new LambdaQueryWrapper<SearchHistory>()
                        .eq(SearchHistory::getUserId, userId)
                        .orderByDesc(SearchHistory::getCreatedAt)
                        .last("LIMIT 10")
        );
    }

    @Override
    @Transactional
    public void removeHistoryItem(Integer userId, String query) {
        searchHistoryMapper.delete(new LambdaQueryWrapper<SearchHistory>()
                .eq(SearchHistory::getUserId, userId).eq(SearchHistory::getQuery, query));
    }

    @Override
    @Transactional
    public void clearSearchHistory(Integer userId) {
        searchHistoryMapper.delete(
                new LambdaQueryWrapper<SearchHistory>()
                        .eq(SearchHistory::getUserId, userId)
                );
    }
}
