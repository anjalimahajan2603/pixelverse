package com.pixelverse.service;

import com.pixelverse.dto.AuthDtos.UserSummary;
import com.pixelverse.dto.PhotoDtos.PhotoResponse;
import com.pixelverse.dto.UserDtos.ProfileUpdateRequest;
import com.pixelverse.dto.UserDtos.UserProfileResponse;
import com.pixelverse.entity.Photo;
import com.pixelverse.entity.User;
import com.pixelverse.exception.ApiException;
import com.pixelverse.repository.BookmarkRepository;
import com.pixelverse.repository.PhotoLikeRepository;
import com.pixelverse.repository.PhotoRepository;
import com.pixelverse.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.URI;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class UserService {

    private static final long MAX_PROFILE_IMAGE_BYTES = 5L * 1024 * 1024;
    private static final Set<String> ALLOWED_IMAGE_TYPES = Set.of("image/jpeg", "image/png", "image/webp");

    private final UserRepository userRepository;
    private final PhotoRepository photoRepository;
    private final PhotoLikeRepository photoLikeRepository;
    private final BookmarkRepository bookmarkRepository;
    private final PhotoService photoService;
    private final AuthService authService;
    private final FollowService followService;
    private final CloudinaryUploadService cloudinaryUploadService;

    public UserService(UserRepository userRepository,
                       PhotoRepository photoRepository,
                       PhotoLikeRepository photoLikeRepository,
                       BookmarkRepository bookmarkRepository,
                       PhotoService photoService,
                       AuthService authService,
                       FollowService followService,
                       CloudinaryUploadService cloudinaryUploadService) {
        this.userRepository = userRepository;
        this.photoRepository = photoRepository;
        this.photoLikeRepository = photoLikeRepository;
        this.bookmarkRepository = bookmarkRepository;
        this.photoService = photoService;
        this.authService = authService;
        this.followService = followService;
        this.cloudinaryUploadService = cloudinaryUploadService;
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getProfile(String username, User viewer) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> ApiException.notFound("Creator not found: " + username));
        List<Photo> photos = photoRepository.findByOwnerIdOrderByCreatedAtDesc(user.getId());
        List<PhotoResponse> mapped = photos.stream()
                .map(photo -> photoService.toResponse(photo, viewer))
                .toList();
        long totalLikes = photoLikeRepository.countByPhotoOwnerId(user.getId());
        long followersCount = followService.countFollowers(user.getId());
        long followingCount = followService.countFollowing(user.getId());
        boolean isFollowing = viewer != null && followService.isFollowing(viewer.getId(), user.getId());
        return new UserProfileResponse(authService.toSummary(user), photos.size(), totalLikes,
                followersCount, followingCount, isFollowing, mapped);
    }

    @Transactional(readOnly = true)
    public List<PhotoResponse> getBookmarks(User user) {
        List<Photo> photos = bookmarkRepository.findBookmarkedPhotosByUserId(user.getId());
        return photos.stream()
                .map(photo -> photoService.toResponse(photo, user))
                .toList();
    }

    @Transactional
    public UserSummary updateProfile(User current, ProfileUpdateRequest request) {
        User user = requireCurrentUser(current);
        user.setDisplayName(request.displayName().trim());
        user.setBio(clean(request.bio()));
        user.setLocation(clean(request.location()));
        user.setSpecialty(clean(request.specialty()));
        user.setWebsiteUrl(normalizeWebsiteUrl(request.websiteUrl()));
        user.setInstagramHandle(normalizeInstagramHandle(request.instagramHandle()));
        userRepository.save(user);
        return authService.toSummary(user);
    }

    @Transactional
    public UserSummary updateAvatar(User current, MultipartFile file) {
        ImagePayload image = validateProfileImage(file);
        String url = cloudinaryUploadService.uploadImage(image.bytes(), "profile-image." + image.extension());
        User user = requireCurrentUser(current);
        user.setAvatarUrl(url);
        userRepository.save(user);
        return authService.toSummary(user);
    }

    @Transactional
    public UserSummary updateCover(User current, MultipartFile file) {
        ImagePayload image = validateProfileImage(file);
        String url = cloudinaryUploadService.uploadImage(image.bytes(), "profile-cover." + image.extension());
        User user = requireCurrentUser(current);
        user.setCoverUrl(url);
        userRepository.save(user);
        return authService.toSummary(user);
    }

    private User requireCurrentUser(User current) {
        return userRepository.findById(current.getId())
                .orElseThrow(() -> ApiException.notFound("User not found"));
    }

    private ImagePayload validateProfileImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw ApiException.badRequest("Choose an image to upload");
        }
        if (file.getSize() > MAX_PROFILE_IMAGE_BYTES) {
            throw ApiException.badRequest("Profile images must be 5 MB or smaller");
        }
        String contentType = file.getContentType() == null
                ? ""
                : file.getContentType().trim().toLowerCase(Locale.ROOT);
        if (contentType.equals("image/jpg") || contentType.equals("image/pjpeg")) {
            contentType = "image/jpeg";
        }
        if (!ALLOWED_IMAGE_TYPES.contains(contentType)) {
            throw ApiException.badRequest("Profile images must be JPG, PNG, or WebP");
        }
        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw ApiException.badRequest("Could not read that image");
        }
        if (bytes.length == 0 || !hasValidSignature(contentType, bytes)) {
            throw ApiException.badRequest("Upload a valid JPG, PNG, or WebP image");
        }
        String extension = switch (contentType) {
            case "image/png" -> "png";
            case "image/webp" -> "webp";
            default -> "jpg";
        };
        return new ImagePayload(bytes, extension);
    }

    private boolean hasValidSignature(String contentType, byte[] bytes) {
        return switch (contentType) {
            case "image/jpeg" -> bytes.length >= 3
                    && (bytes[0] & 0xFF) == 0xFF
                    && (bytes[1] & 0xFF) == 0xD8
                    && (bytes[2] & 0xFF) == 0xFF;
            case "image/png" -> bytes.length >= 8
                    && (bytes[0] & 0xFF) == 0x89
                    && bytes[1] == 'P'
                    && bytes[2] == 'N'
                    && bytes[3] == 'G'
                    && bytes[4] == 0x0D
                    && bytes[5] == 0x0A
                    && bytes[6] == 0x1A
                    && bytes[7] == 0x0A;
            case "image/webp" -> bytes.length >= 12
                    && bytes[0] == 'R'
                    && bytes[1] == 'I'
                    && bytes[2] == 'F'
                    && bytes[3] == 'F'
                    && bytes[8] == 'W'
                    && bytes[9] == 'E'
                    && bytes[10] == 'B'
                    && bytes[11] == 'P';
            default -> false;
        };
    }

    private String normalizeWebsiteUrl(String raw) {
        String value = clean(raw);
        if (value == null) {
            return null;
        }
        String candidate = value.matches("(?i)^https?://.*") ? value : "https://" + value;
        try {
            URI uri = URI.create(candidate);
            String scheme = uri.getScheme();
            String host = uri.getHost();
            if (scheme == null
                    || !(scheme.equalsIgnoreCase("http") || scheme.equalsIgnoreCase("https"))
                    || host == null || host.isBlank()) {
                throw new IllegalArgumentException("Invalid URL");
            }
        } catch (IllegalArgumentException ex) {
            throw ApiException.badRequest("Website URL must be a valid http(s) URL");
        }
        if (candidate.length() > 500) {
            throw ApiException.badRequest("Website URL must be at most 500 characters");
        }
        return candidate;
    }

    private String normalizeInstagramHandle(String raw) {
        String value = clean(raw);
        if (value == null) {
            return null;
        }
        value = value.replaceFirst("(?i)^(https?://)?(www\\.)?instagram\\.com/", "");
        value = value.replaceAll("[/?#].*$", "");
        value = value.replaceFirst("^@+", "");
        if (value.isBlank() || value.length() > 30 || !value.matches("[A-Za-z0-9._]+")) {
            throw ApiException.badRequest(
                    "Instagram handle must contain only letters, numbers, periods, and underscores");
        }
        return value;
    }

    private String clean(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private record ImagePayload(byte[] bytes, String extension) {
    }
}
