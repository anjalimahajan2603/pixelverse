package com.pixelverse.service;

import com.pixelverse.dto.PhotoDtos.PhotoResponse;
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

import java.util.List;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PhotoRepository photoRepository;
    private final PhotoLikeRepository photoLikeRepository;
    private final BookmarkRepository bookmarkRepository;
    private final PhotoService photoService;
    private final AuthService authService;
    private final FollowService followService;

    public UserService(UserRepository userRepository,
                       PhotoRepository photoRepository,
                       PhotoLikeRepository photoLikeRepository,
                       BookmarkRepository bookmarkRepository,
                       PhotoService photoService,
                       AuthService authService,
                       FollowService followService) {
        this.userRepository = userRepository;
        this.photoRepository = photoRepository;
        this.photoLikeRepository = photoLikeRepository;
        this.bookmarkRepository = bookmarkRepository;
        this.photoService = photoService;
        this.authService = authService;
        this.followService = followService;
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
}
