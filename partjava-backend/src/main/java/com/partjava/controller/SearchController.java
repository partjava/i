package com.partjava.controller;

import com.partjava.common.api.ApiResponse;
import com.partjava.entity.SearchHistory;
import com.partjava.service.SearchService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/search")
public class SearchController {

    private final SearchService searchService;

    public SearchController(SearchService searchService) {
        this.searchService = searchService;
    }

    /**
     * 全局综合跨实体模糊检索
     */
    @GetMapping("/global")
    public ApiResponse<SearchService.SearchResultResp> searchGlobal(
            @RequestAttribute(value = "userId", required = false) Integer userId,
            @RequestParam("query") String query,
            @RequestParam(defaultValue = "1") int page, @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "false") boolean preview) {
        Integer activeUserId = userId;
        SearchService.SearchResultResp result = searchService.searchGlobal(activeUserId, query, page, size);
        if (userId != null && page == 1 && !preview) {
            try { searchService.remember(userId, query); }
            catch (RuntimeException ignored) { /* 历史不可写不影响搜索 */ }
        }
        return ApiResponse.success(result);
    }

    /**
     * 获取当前用户的检索历史词记录 (最多 10 条)
     */
    @GetMapping("/history")
    public ApiResponse<List<SearchHistory>> getHistory(
            @RequestAttribute(value = "userId", required = false) Integer userId) {
        Integer activeUserId = userId;
        List<SearchHistory> list = userId == null ? List.of() : searchService.getSearchHistory(activeUserId);
        return ApiResponse.success(list);
    }

    /**
     * 清空当前登录学员的全部搜索历史
     */
    @DeleteMapping("/history")
    public ApiResponse<Void> clearHistory(
            @RequestAttribute(value = "userId", required = false) Integer userId) {
        Integer activeUserId = userId;
        if (userId != null) searchService.clearSearchHistory(activeUserId);
        return ApiResponse.success(null);
    }

    @DeleteMapping("/history/item")
    public ApiResponse<Void> removeHistoryItem(
            @RequestAttribute(value = "userId", required = false) Integer userId,
            @RequestParam String query) {
        if (userId == null) throw new org.springframework.web.server.ResponseStatusException(
                org.springframework.http.HttpStatus.UNAUTHORIZED, "请先登录");
        searchService.removeHistoryItem(userId, query);
        return ApiResponse.success(null);
    }
}
