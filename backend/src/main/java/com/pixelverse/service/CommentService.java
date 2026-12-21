package com.pixelverse.service;

import com.pixelverse.dto.AuthDtos.UserSummary;
import com.pixelverse.dto.CommentDtos.CommentLikeResponse;
import com.pixelverse.dto.CommentDtos.CommentRequest;
import com.pixelverse.dto.CommentDtos.CommentResponse;
import com.pixelverse.dto.CommentDtos.PinResponse;
import com.pixelverse.dto.CommentDtos.ReportResponse;
import com.pixelverse.entity.Comment;
import com.pixelverse.entity.CommentLike;
import com.pixelverse.entity.Photo;
import com.pixelverse.entity.User;
import com.pixelverse.exception.ApiException;
import com.pixelverse.repository.CommentLikeRepository;
import com.pixelverse.repository.CommentRepository;
import com.pixelverse.repository.PhotoRepository;
import com.pixelverse.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

@Service
public class CommentService {

    private final CommentRepository commentRepository;
    private final CommentLikeRepository commentLikeRepository;
    private final PhotoRepository photoRepository;
    private final UserRepository userRepository;

    public CommentService(CommentRepository commentRepository,
                          CommentLikeRepository commentLikeRepository,
                          PhotoRepository photoRepository,
                          UserRepository userRepository) {
        this.commentRepository = commentRepository;
        this.commentLikeRepository = commentLikeRepository;
        this.photoRepository = photoRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<CommentResponse> getComments(Long photoId, User viewer) {
        requirePhoto(photoId);
        List<Comment> all = commentRepository.findByPhotoIdWithDetails(photoId);
        List<Comment> topLevel = new ArrayList<>();
        Map<Long, List<Comment>> repliesByParent = new LinkedHashMap<>();

        for (Comment comment : all) {
            Comment parent = comment.getParentComment();
            if (parent == null) {
                topLevel.add(comment);
            } else {
                repliesByParent.computeIfAbsent(parent.getId(), key -> new ArrayList<>()).add(comment);
            }
        }

        topLevel.sort(Comparator
                .comparing(Comment::isPinned).reversed()
                .thenComparing(Comment::getCreatedAt));

        Set<Long> likedIds = viewer == null
                ? Set.of()
                : commentLikeRepository.findLikedCommentIds(viewer.getId(), photoId);

        return topLevel.stream()
                .map(comment -> toResponse(comment, likedIds, repliesByParent.getOrDefault(comment.getId(), List.of())))
                .toList();
    }

    @Transactional
    public CommentResponse addComment(User user, Long photoId, CommentRequest request) {
        Photo photo = requirePhoto(photoId);
        String content = request.resolvedContent();
        if (content == null || content.trim().isEmpty()) {
            throw ApiException.badRequest("Comment cannot be empty");
        }

        Comment parent = null;
        if (request.parentCommentId() != null) {
            parent = commentRepository.findById(request.parentCommentId())
                    .orElseThrow(() -> ApiException.notFound("Parent comment not found"));
            if (!parent.getPhoto().getId().equals(photoId)) {
                throw ApiException.badRequest("Parent comment belongs to another photo");
            }
            if (parent.getParentComment() != null) {
                throw ApiException.badRequest("Replies can only be added to top-level comments");
            }
        }

        Comment comment = new Comment();
        comment.setUser(userRepository.getReferenceById(user.getId()));
        comment.setPhoto(photo);
        comment.setParentComment(parent);
        comment.setContent(content.trim());
        Comment saved = commentRepository.save(comment);
        return toResponse(saved, Set.of(), List.of());
    }

    @Transactional
    public PinResponse togglePin(User user, Long photoId, Long commentId) {
        Photo photo = requirePhoto(photoId);
        if (!photo.getOwner().getId().equals(user.getId())) {
            throw ApiException.forbidden("Only the photo owner can pin comments");
        }
        Comment comment = requireCommentOnPhoto(photoId, commentId);
        if (comment.getParentComment() != null) {
            throw ApiException.badRequest("Only top-level comments can be pinned");
        }
        comment.setPinned(!comment.isPinned());
        Comment saved = commentRepository.save(comment);
        return new PinResponse(saved.isPinned());
    }

    @Transactional
    public CommentLikeResponse toggleLike(User user, Long photoId, Long commentId) {
        requirePhoto(photoId);
        Comment comment = requireCommentOnPhoto(photoId, commentId);
        Optional<CommentLike> existing = commentLikeRepository.findByCommentIdAndUserId(commentId, user.getId());
        boolean liked;
        if (existing.isPresent()) {
            commentLikeRepository.delete(existing.get());
            liked = false;
        } else {
            CommentLike like = new CommentLike();
            like.setComment(comment);
            like.setUser(userRepository.getReferenceById(user.getId()));
            commentLikeRepository.save(like);
            liked = true;
        }
        long likesCount = commentLikeRepository.countByCommentId(commentId);
        comment.setLikesCount((int) likesCount);
        commentRepository.save(comment);
        return new CommentLikeResponse(likesCount, liked);
    }

    @Transactional
    public ReportResponse reportComment(User user, Long photoId, Long commentId) {
        requirePhoto(photoId);
        Comment comment = requireCommentOnPhoto(photoId, commentId);
        if (!comment.isReported()) {
            comment.setReported(true);
            commentRepository.save(comment);
        }
        return new ReportResponse(true);
    }

    private CommentResponse toResponse(Comment comment, Set<Long> likedIds, List<Comment> replies) {
        User author = comment.getUser();
        UserSummary summary = new UserSummary(author.getId(), author.getUsername(), author.getDisplayName(),
                author.getBio(), author.getLocation(), author.getSpecialty(), author.getWebsiteUrl(),
                author.getInstagramHandle(), author.getAvatarUrl(), author.getCoverUrl(), author.getCreatedAt());
        Long parentId = comment.getParentComment() == null ? null : comment.getParentComment().getId();
        List<CommentResponse> replyResponses = replies.stream()
                .map(reply -> toResponse(reply, likedIds, List.of()))
                .toList();
        return new CommentResponse(
                comment.getId(),
                comment.getPhoto().getId(),
                parentId,
                comment.getContent(),
                comment.getContent(),
                summary,
                comment.isPinned(),
                comment.isReported(),
                comment.getLikesCount(),
                likedIds.contains(comment.getId()),
                comment.getCreatedAt(),
                replyResponses);
    }

    private Photo requirePhoto(Long photoId) {
        return photoRepository.findById(photoId)
                .orElseThrow(() -> ApiException.notFound("Photo not found"));
    }

    private Comment requireCommentOnPhoto(Long photoId, Long commentId) {
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> ApiException.notFound("Comment not found"));
        if (!comment.getPhoto().getId().equals(photoId)) {
            throw ApiException.notFound("Comment not found");
        }
        return comment;
    }
}
