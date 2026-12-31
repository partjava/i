package com.partjava.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.partjava.entity.Comment;
import com.partjava.entity.CommentLike;
import com.partjava.entity.User;
import com.partjava.repository.CommentLikeMapper;
import com.partjava.repository.CommentMapper;
import com.partjava.repository.UserMapper;
import com.partjava.service.CommentService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Slf4j
@Service
public class CommentServiceImpl implements CommentService {

    private final CommentMapper commentMapper;
    private final CommentLikeMapper commentLikeMapper;
    private final UserMapper userMapper;

    @Autowired
    public CommentServiceImpl(CommentMapper commentMapper,
                              CommentLikeMapper commentLikeMapper,
                              UserMapper userMapper) {
        this.commentMapper = commentMapper;
        this.commentLikeMapper = commentLikeMapper;
        this.userMapper = userMapper;
    }

    @Override
    public List<Comment> getCommentTreeByNoteId(Long userId, Long noteId, Long parentId, int page) {
        var query = new LambdaQueryWrapper<Comment>().eq(Comment::getNoteId, noteId);
        if (parentId == null) {
            query.and(w -> w.isNull(Comment::getParentId)
                    .or().notExists("SELECT 1 FROM comments p WHERE p.id=comments.parent_id AND p.note_id=comments.note_id"));
        } else query.eq(Comment::getParentId, parentId);
        List<Comment> allComments = commentMapper.selectList(query
                .orderByAsc(Comment::getCreatedAt, Comment::getId)
                .last("LIMIT 20 OFFSET " + (Math.max(1L, page) - 1) * 20));
        if (allComments.isEmpty()) {
            return new ArrayList<>();
        }

        // 2. 批量查找相关的用户信息和点赞信息，避免循环连表 (N+1问题)
        List<Long> userIds = allComments.stream().map(Comment::getUserId).distinct().collect(Collectors.toList());
        List<User> users = userMapper.selectBatchIds(userIds);
        Map<Long, User> userMap = users.stream().collect(Collectors.toMap(User::getId, u -> u));

        // 批量统计点赞数并装载点赞映射
        List<Long> commentIds = allComments.stream().map(Comment::getId).collect(Collectors.toList());
        
        var likes = commentLikeMapper.selectMaps(new com.baomidou.mybatisplus.core.conditions.query.QueryWrapper<CommentLike>()
                .select("comment_id AS cid", "COUNT(*) AS cnt").in("comment_id", commentIds).groupBy("comment_id"));
        var replies = commentMapper.selectMaps(new com.baomidou.mybatisplus.core.conditions.query.QueryWrapper<Comment>()
                .select("parent_id AS cid", "COUNT(*) AS cnt").eq("note_id", noteId)
                .in("parent_id", commentIds).groupBy("parent_id"));
        java.util.Set<Long> mine = new java.util.HashSet<>();
        if (userId != null) commentLikeMapper.selectList(new LambdaQueryWrapper<CommentLike>()
                .select(CommentLike::getCommentId).eq(CommentLike::getUserId, userId).in(CommentLike::getCommentId, commentIds))
                .forEach(like -> mine.add(like.getCommentId()));
        var likeCounts = counts(likes);
        var replyCounts = counts(replies);
        // 3. 为所有评论组装基础拓展属性 (作者名、头像、点赞统计、当前用户点赞状态)
        for (Comment c : allComments) {
            User author = userMap.get(c.getUserId());
            if (author != null) {
                c.setAuthorName(author.getNickname());
                c.setAuthorAvatar(author.getAvatar());
            } else {
                c.setAuthorName("未知学员");
            }

            c.setLikeCount(likeCounts.getOrDefault(c.getId(), 0));
            c.setLiked(mine.contains(c.getId()));
            c.setReplies(new ArrayList<>());
            c.setReplyCount(replyCounts.getOrDefault(c.getId(), 0));
        }
        return allComments;
    }

    private Map<Long,Integer> counts(List<Map<String,Object>> rows) {
        Map<Long,Integer> result = new java.util.HashMap<>();
        for (var row : rows) result.put(((Number)row.get("cid")).longValue(), ((Number)row.get("cnt")).intValue());
        return result;
    }

    @Override
    @Transactional
    public Comment postComment(Long userId, Comment comment) {
        comment.setUserId(userId);
        comment.setCreatedAt(LocalDateTime.now());
        commentMapper.insert(comment);

        // 装配回显的昵称和头像
        User user = userMapper.selectById(userId);
        if (user != null) {
            comment.setAuthorName(user.getNickname());
            comment.setAuthorAvatar(user.getAvatar());
        }
        comment.setLikeCount(0);
        comment.setLiked(false);
        comment.setReplies(new ArrayList<>());

        return comment;
    }

    @Override
    @Transactional
    public void deleteComment(Long userId, Long commentId) {
        Comment existing = commentMapper.selectById(commentId);
        if (existing == null) {
            throw new IllegalArgumentException("评论已不存在");
        }

        User user = userMapper.selectById(userId);
        if (user == null) {
            throw new IllegalArgumentException("当前登录账号不存在");
        }

        // 只有评论作者或管理员可删
        if (!existing.getUserId().equals(userId) && !"ADMIN".equalsIgnoreCase(user.getRole())) {
            throw new AccessDeniedException("您没有权限删除此条评论");
        }

        // 级联物理删除子回复
        commentMapper.delete(new LambdaQueryWrapper<Comment>().eq(Comment::getParentId, commentId));
        commentMapper.deleteById(commentId);
    }

    @Override
    @Transactional
    public void toggleLikeComment(Long userId, Long commentId) {
        CommentLike existing = commentLikeMapper.selectOne(
                new LambdaQueryWrapper<CommentLike>()
                        .eq(CommentLike::getCommentId, commentId)
                        .eq(CommentLike::getUserId, userId)
        );
        if (existing != null) {
            commentLikeMapper.deleteById(existing.getId());
        } else {
            CommentLike commentLike = new CommentLike();
            commentLike.setCommentId(commentId);
            commentLike.setUserId(userId);
            commentLike.setCreatedAt(LocalDateTime.now());
            commentLikeMapper.insert(commentLike);
        }
    }
}
