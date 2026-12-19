package com.pixelverse.service;

import com.pixelverse.dto.AuthDtos.UserSummary;
import com.pixelverse.dto.CommentDtos.CommentRequest;
import com.pixelverse.dto.CommentDtos.CommentResponse;
import com.pixelverse.dto.PhotoDtos.LikeResponse;
import com.pixelverse.entity.Comment;
import com.pixelverse.entity.Photo;
import com.pixelverse.entity.PhotoLike;
import com.pixelverse.entity.User;
import com.pixelverse.exception.ApiException;
import com.pixelverse.repository.CommentRepository;
import com.pixelverse.repository.PhotoLikeRepository;
import com.pixelverse.repository.PhotoRepository;
import com.pixelverse.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
public class InteractionService {

    private final PhotoRepository photoRepository;
    private final PhotoLikeRepository photoLikeRepository;
    private final CommentRepository commentRepository;
    private final UserRepository userRepository;

    public InteractionService(PhotoRepository photoRepository,
                              PhotoLikeRepository photoLikeRepository,
                              CommentRepository commentRepository,
                              UserRepository userRepository) {
        this.photoRepository = photoRepository;
        this.photoLikeRepository = photoLikeRepository;
        this.commentRepository = commentRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public LikeResponse toggleLike(User user, Long photoId) {
        Photo photo = requirePhoto(photoId);
        Optional<PhotoLike> existing = photoLikeRepository.findByUserIdAndPhotoId(user.getId(), photoId);
        boolean liked;
        if (existing.isPresent()) {
            photoLikeRepository.delete(existing.get());
            liked = false;
        } else {
            PhotoLike like = new PhotoLike();
            like.setUser(userRepository.getReferenceById(user.getId()));
            like.setPhoto(photo);
            photoLikeRepository.save(like);
            liked = true;
        }
        return new LikeResponse(photoLikeRepository.countByPhotoId(photoId), liked);
    }

    @Transactional(readOnly = true)
    public List<CommentResponse> getComments(Long photoId) {
        requirePhoto(photoId);
        return commentRepository.findByPhotoIdOrderByCreatedAtAsc(photoId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public CommentResponse addComment(User user, Long photoId, CommentRequest request) {
        Photo photo = requirePhoto(photoId);
        String text = request.text().trim();
        if (text.isEmpty()) {
            throw ApiException.badRequest("Comment cannot be empty");
        }
        Comment comment = new Comment();
        comment.setUser(userRepository.getReferenceById(user.getId()));
        comment.setPhoto(photo);
        comment.setText(text);
        Comment saved = commentRepository.save(comment);
        return toResponse(saved);
    }

    private CommentResponse toResponse(Comment comment) {
        User author = comment.getUser();
        UserSummary summary = new UserSummary(author.getId(), author.getUsername(), author.getBio(),
                author.getAvatarUrl(), author.getCreatedAt());
        return new CommentResponse(comment.getId(), comment.getText(), summary, comment.getCreatedAt());
    }

    private Photo requirePhoto(Long photoId) {
        return photoRepository.findById(photoId)
                .orElseThrow(() -> ApiException.notFound("Photo not found"));
    }
}
