package com.pixelverse.service;

import com.pixelverse.dto.AuthDtos.UserSummary;
import com.pixelverse.dto.PhotoDtos.DownloadResponse;
import com.pixelverse.dto.PhotoDtos.PageResponse;
import com.pixelverse.dto.PhotoDtos.PhotoCreateRequest;
import com.pixelverse.dto.PhotoDtos.PhotoResponse;
import com.pixelverse.dto.PhotoDtos.PhotoUpdateRequest;
import com.pixelverse.dto.RatingDtos.RatingSummary;
import com.pixelverse.dto.RatingDtos.UserRatingResponse;
import com.pixelverse.dto.ReactionDtos.ReactionResponse;
import com.pixelverse.entity.Category;
import com.pixelverse.entity.LicenseType;
import com.pixelverse.entity.OrderStatus;
import com.pixelverse.entity.Photo;
import com.pixelverse.entity.User;
import com.pixelverse.exception.ApiException;
import com.pixelverse.repository.BookmarkRepository;
import com.pixelverse.repository.CommentLikeRepository;
import com.pixelverse.repository.CommentRepository;
import com.pixelverse.repository.OrderRepository;
import com.pixelverse.repository.PhotoLikeRepository;
import com.pixelverse.repository.PhotoRatingRepository;
import com.pixelverse.repository.PhotoReactionRepository;
import com.pixelverse.repository.PhotoRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service
public class PhotoService {

    private final PhotoRepository photoRepository;
    private final PhotoLikeRepository photoLikeRepository;
    private final CommentRepository commentRepository;
    private final CommentLikeRepository commentLikeRepository;
    private final OrderRepository orderRepository;
    private final CloudinaryUrlService cloudinaryUrlService;
    private final ReactionService reactionService;
    private final RatingService ratingService;
    private final BookmarkRepository bookmarkRepository;
    private final PhotoReactionRepository photoReactionRepository;
    private final PhotoRatingRepository photoRatingRepository;

    public PhotoService(PhotoRepository photoRepository,
                        PhotoLikeRepository photoLikeRepository,
                        CommentRepository commentRepository,
                        CommentLikeRepository commentLikeRepository,
                        OrderRepository orderRepository,
                        CloudinaryUrlService cloudinaryUrlService,
                        ReactionService reactionService,
                        RatingService ratingService,
                        BookmarkRepository bookmarkRepository,
                        PhotoReactionRepository photoReactionRepository,
                        PhotoRatingRepository photoRatingRepository) {
        this.photoRepository = photoRepository;
        this.photoLikeRepository = photoLikeRepository;
        this.commentRepository = commentRepository;
        this.commentLikeRepository = commentLikeRepository;
        this.orderRepository = orderRepository;
        this.cloudinaryUrlService = cloudinaryUrlService;
        this.reactionService = reactionService;
        this.ratingService = ratingService;
        this.bookmarkRepository = bookmarkRepository;
        this.photoReactionRepository = photoReactionRepository;
        this.photoRatingRepository = photoRatingRepository;
    }

    @Transactional
    public PhotoResponse create(User owner, PhotoCreateRequest request) {
        String imageUrl = request.imageUrl().trim();
        if (!imageUrl.startsWith("https://") && !imageUrl.startsWith("http://")) {
            throw ApiException.badRequest("imageUrl must be a valid http(s) URL returned by Cloudinary");
        }

        boolean paid = Boolean.TRUE.equals(request.isForSale()) || request.licenseType() == LicenseType.PAID;
        BigDecimal price = request.price() == null ? BigDecimal.ZERO : request.price();
        if (paid && price.compareTo(BigDecimal.ZERO) <= 0) {
            throw ApiException.badRequest("Paid photos need a price greater than 0");
        }

        Photo photo = new Photo();
        photo.setTitle(request.title().trim());
        photo.setDescription(request.description() == null ? null : request.description().trim());
        photo.setCategory(request.category());
        photo.setTags(request.tags() == null ? null : request.tags().trim());
        photo.setImageUrl(imageUrl);
        String thumbnail = request.thumbnailUrl() == null || request.thumbnailUrl().isBlank()
                ? cloudinaryUrlService.thumbnail(imageUrl)
                : request.thumbnailUrl().trim();
        photo.setThumbnailUrl(thumbnail);
        photo.setOriginalSizeKB(request.originalSizeKB());
        photo.setCompressedSizeKB(request.compressedSizeKB());
        photo.setForSale(paid);
        photo.setLicenseType(paid ? LicenseType.PAID : LicenseType.FREE);
        photo.setPrice(paid
                ? price.setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
        photo.setOwner(owner);

        Photo saved = photoRepository.save(photo);
        return toResponse(saved, owner);
    }

    @Transactional(readOnly = true)
    public PageResponse<PhotoResponse> getFeed(String categoryRaw, String search, int page, int size,
                                               String sort, User viewer) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 48);

        Category category = Category.from(categoryRaw);
        String query = search == null ? "" : search.trim();
        boolean mostAppreciated = sort != null
                && (sort.equalsIgnoreCase("most_appreciated")
                || sort.equalsIgnoreCase("most-appreciated")
                || sort.equalsIgnoreCase("appreciated"));

        Page<Photo> result;
        if (mostAppreciated) {
            Pageable pageable = PageRequest.of(safePage, safeSize);
            String searchParam = query.isEmpty() ? null : query;
            result = photoRepository.findMostAppreciated(category, searchParam, pageable);
        } else {
            Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt"));
            if (category != null && !query.isEmpty()) {
                result = photoRepository.searchByCategory(category, query, pageable);
            } else if (category != null) {
                result = photoRepository.findByCategory(category, pageable);
            } else if (!query.isEmpty()) {
                result = photoRepository.search(query, pageable);
            } else {
                result = photoRepository.findAll(pageable);
            }
        }

        List<PhotoResponse> content = result.getContent().stream()
                .map(photo -> toResponse(photo, viewer))
                .toList();
        return new PageResponse<>(content, result.getNumber(), result.getSize(),
                result.getTotalElements(), result.getTotalPages(), result.isLast());
    }

    @Transactional(readOnly = true)
    public PhotoResponse getById(Long id, User viewer) {
        return toResponse(requirePhoto(id), viewer);
    }

    @Transactional
    public PhotoResponse update(User user, Long id, PhotoUpdateRequest request) {
        Photo photo = requirePhoto(id);
        requireOwner(photo, user);

        if (request.title() != null) {
            if (request.title().isBlank()) {
                throw ApiException.badRequest("Title cannot be blank");
            }
            photo.setTitle(request.title().trim());
        }
        if (request.description() != null) {
            photo.setDescription(request.description().trim());
        }
        if (request.category() != null) {
            photo.setCategory(request.category());
        }
        if (request.tags() != null) {
            photo.setTags(request.tags().trim());
        }

        boolean paid = photo.getLicenseType() == LicenseType.PAID;
        if (request.licenseType() != null) {
            paid = request.licenseType() == LicenseType.PAID;
        }
        if (request.isForSale() != null) {
            paid = request.isForSale();
        }

        BigDecimal price = request.price() != null ? request.price() : photo.getPrice();
        if (paid && (price == null || price.compareTo(BigDecimal.ZERO) <= 0)) {
            throw ApiException.badRequest("Paid photos need a price greater than 0");
        }
        photo.setForSale(paid);
        photo.setLicenseType(paid ? LicenseType.PAID : LicenseType.FREE);
        photo.setPrice(paid
                ? price.setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));

        Photo saved = photoRepository.save(photo);
        return toResponse(saved, user);
    }

    @Transactional
    public void delete(User user, Long id) {
        Photo photo = requirePhoto(id);
        requireOwner(photo, user);
        if (orderRepository.existsByPhotoId(id)) {
            throw ApiException.conflict("This photo has order history and cannot be deleted");
        }
        commentLikeRepository.deleteByPhotoId(id);
        commentRepository.deleteRepliesByPhotoId(id);
        commentRepository.deleteByPhotoId(id);
        photoReactionRepository.deleteByPhotoId(id);
        bookmarkRepository.deleteByPhotoId(id);
        photoRatingRepository.deleteByPhotoId(id);
        photoLikeRepository.deleteByPhotoId(id);
        photoRepository.deleteById(id);
    }

    @Transactional(readOnly = true)
    public DownloadResponse getDownloadUrl(User viewer, Long id) {
        Photo photo = requirePhoto(id);
        boolean isOwner = photo.getOwner().getId().equals(viewer.getId());
        boolean purchased = orderRepository.existsByBuyerIdAndPhotoIdAndStatus(
                viewer.getId(), id, OrderStatus.COMPLETED);
        if (photo.getLicenseType() == LicenseType.PAID && !isOwner && !purchased) {
            throw ApiException.forbidden("Purchase this photo to download the full-resolution file");
        }
        return new DownloadResponse(cloudinaryUrlService.attachment(photo.getImageUrl()));
    }

    @Transactional(readOnly = true)
    public PhotoResponse toResponse(Photo photo, User viewer) {
        User owner = photo.getOwner();
        boolean isOwner = viewer != null && owner.getId().equals(viewer.getId());
        boolean purchased = viewer != null && orderRepository.existsByBuyerIdAndPhotoIdAndStatus(
                viewer.getId(), photo.getId(), OrderStatus.COMPLETED);
        boolean paid = photo.getLicenseType() == LicenseType.PAID;
        boolean canDownload = !paid || isOwner || purchased;

        String rawUrl = photo.getImageUrl();
        String displayUrl = canDownload ? rawUrl : cloudinaryUrlService.watermarked(rawUrl);
        String previewUrl = paid ? cloudinaryUrlService.watermarked(rawUrl) : rawUrl;
        String thumbnailUrl = photo.getThumbnailUrl();
        if (thumbnailUrl == null || thumbnailUrl.isBlank()) {
            thumbnailUrl = cloudinaryUrlService.thumbnail(rawUrl);
        }
        if (paid && !canDownload) {
            thumbnailUrl = cloudinaryUrlService.watermarkedThumbnail(rawUrl);
        }

        long likeCount = photoLikeRepository.countByPhotoId(photo.getId());
        long commentCount = commentRepository.countByPhotoId(photo.getId());
        boolean liked = viewer != null
                && photoLikeRepository.existsByUserIdAndPhotoId(viewer.getId(), photo.getId());

        Long viewerId = viewer == null ? null : viewer.getId();
        ReactionResponse reactions = reactionService.getSummary(photo.getId(), viewerId);
        boolean bookmarked = viewerId != null
                && bookmarkRepository.existsByUserIdAndPhotoId(viewerId, photo.getId());
        RatingSummary ratingSummary = ratingService.getSummary(photo.getId());
        UserRatingResponse myRating = ratingService.getMyRating(photo.getId(), viewerId);

        return new PhotoResponse(
                photo.getId(),
                photo.getTitle(),
                photo.getDescription(),
                photo.getCategory().name(),
                photo.getTags(),
                displayUrl,
                thumbnailUrl,
                previewUrl,
                photo.getOriginalSizeKB(),
                photo.getCompressedSizeKB(),
                photo.isForSale(),
                photo.getPrice(),
                photo.getLicenseType().name(),
                new UserSummary(owner.getId(), owner.getUsername(), owner.getDisplayName(), owner.getBio(),
                        owner.getLocation(), owner.getSpecialty(), owner.getWebsiteUrl(),
                        owner.getInstagramHandle(), owner.getAvatarUrl(), owner.getCoverUrl(),
                        owner.getCreatedAt()),
                photo.getCreatedAt(),
                likeCount,
                commentCount,
                liked,
                isOwner,
                canDownload,
                purchased,
                reactions.counts(),
                reactions.total(),
                reactions.userReaction(),
                bookmarked,
                ratingSummary,
                myRating);
    }

    private Photo requirePhoto(Long id) {
        return photoRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Photo not found"));
    }

    private void requireOwner(Photo photo, User user) {
        if (!photo.getOwner().getId().equals(user.getId())) {
            throw ApiException.forbidden("Only the photo owner can perform this action");
        }
    }
}
