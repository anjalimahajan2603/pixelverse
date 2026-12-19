package com.pixelverse.service;

import com.pixelverse.dto.RatingDtos.PhotoRatingRequest;
import com.pixelverse.dto.RatingDtos.RatingResponse;
import com.pixelverse.dto.RatingDtos.RatingSummary;
import com.pixelverse.dto.RatingDtos.UserRatingResponse;
import com.pixelverse.entity.Photo;
import com.pixelverse.entity.PhotoRating;
import com.pixelverse.entity.User;
import com.pixelverse.exception.ApiException;
import com.pixelverse.repository.PhotoRatingRepository;
import com.pixelverse.repository.PhotoRatingRepository.RatingAggregate;
import com.pixelverse.repository.PhotoRepository;
import com.pixelverse.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
public class RatingService {

    private final PhotoRatingRepository photoRatingRepository;
    private final PhotoRepository photoRepository;
    private final UserRepository userRepository;

    public RatingService(PhotoRatingRepository photoRatingRepository,
                         PhotoRepository photoRepository,
                         UserRepository userRepository) {
        this.photoRatingRepository = photoRatingRepository;
        this.photoRepository = photoRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public RatingSummary getSummary(Long photoId) {
        RatingAggregate aggregate = photoRatingRepository.aggregateByPhotoId(photoId);
        if (aggregate == null) {
            return new RatingSummary(0, 0, 0, 0, 0, 0);
        }
        long count = aggregate.getRatingCount() == null ? 0 : aggregate.getRatingCount();
        return new RatingSummary(
                count,
                round(aggregate.getCreativity()),
                round(aggregate.getComposition()),
                round(aggregate.getLighting()),
                round(aggregate.getVisualQuality()),
                round(aggregate.getOverall()));
    }

    @Transactional(readOnly = true)
    public UserRatingResponse getMyRating(Long photoId, Long userId) {
        if (userId == null) {
            return null;
        }
        return photoRatingRepository.findByPhotoIdAndUserId(photoId, userId)
                .map(this::toUserRating)
                .orElse(null);
    }

    @Transactional(readOnly = true)
    public RatingResponse getRatings(Long photoId, User viewer) {
        requirePhoto(photoId);
        Long viewerId = viewer == null ? null : viewer.getId();
        return new RatingResponse(getSummary(photoId), getMyRating(photoId, viewerId));
    }

    @Transactional
    public RatingResponse rate(User user, Long photoId, PhotoRatingRequest request) {
        Photo photo = requirePhoto(photoId);
        if (photo.getOwner().getId().equals(user.getId())) {
            throw ApiException.forbidden("You cannot rate your own photo");
        }

        Optional<PhotoRating> existing = photoRatingRepository.findByPhotoIdAndUserId(photoId, user.getId());
        PhotoRating rating;
        if (existing.isPresent()) {
            rating = existing.get();
        } else {
            rating = new PhotoRating();
            rating.setPhoto(photo);
            rating.setUser(userRepository.getReferenceById(user.getId()));
        }
        rating.setCreativity(request.creativity());
        rating.setComposition(request.composition());
        rating.setLighting(request.lighting());
        rating.setVisualQuality(request.visualQuality());
        rating.setOverall(request.overall());
        rating.setFeedbackNote(normalizeFeedback(request.feedbackNote()));
        PhotoRating saved = photoRatingRepository.save(rating);
        return new RatingResponse(getSummary(photoId), toUserRating(saved));
    }

    private String normalizeFeedback(String feedbackNote) {
        if (feedbackNote == null) {
            return null;
        }
        String trimmed = feedbackNote.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private UserRatingResponse toUserRating(PhotoRating rating) {
        return new UserRatingResponse(
                rating.getId(),
                rating.getCreativity(),
                rating.getComposition(),
                rating.getLighting(),
                rating.getVisualQuality(),
                rating.getOverall(),
                rating.getFeedbackNote(),
                rating.getCreatedAt());
    }

    private double round(Double value) {
        if (value == null) {
            return 0.0;
        }
        return Math.round(value * 100.0) / 100.0;
    }

    private Photo requirePhoto(Long photoId) {
        return photoRepository.findById(photoId)
                .orElseThrow(() -> ApiException.notFound("Photo not found"));
    }
}
