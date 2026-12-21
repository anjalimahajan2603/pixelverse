package com.pixelverse.controller;

import com.pixelverse.dto.AuthDtos.UserSummary;
import com.pixelverse.dto.FollowDtos.FollowResponse;
import com.pixelverse.dto.PhotoDtos.PhotoResponse;
import com.pixelverse.dto.UserDtos.ProfileUpdateRequest;
import com.pixelverse.dto.UserDtos.UserProfileResponse;
import com.pixelverse.security.CurrentUserService;
import com.pixelverse.service.FollowService;
import com.pixelverse.service.UserService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;
    private final FollowService followService;
    private final CurrentUserService currentUserService;

    public UserController(UserService userService,
                          FollowService followService,
                          CurrentUserService currentUserService) {
        this.userService = userService;
        this.followService = followService;
        this.currentUserService = currentUserService;
    }

    @GetMapping("/me/bookmarks")
    public List<PhotoResponse> getBookmarks() {
        return userService.getBookmarks(currentUserService.require());
    }

    @PutMapping("/me/profile")
    public UserSummary updateProfile(@Valid @RequestBody ProfileUpdateRequest request) {
        return userService.updateProfile(currentUserService.require(), request);
    }

    @PostMapping("/me/avatar")
    public UserSummary updateAvatar(@RequestParam("file") MultipartFile file) {
        return userService.updateAvatar(currentUserService.require(), file);
    }

    @PostMapping("/me/cover")
    public UserSummary updateCover(@RequestParam("file") MultipartFile file) {
        return userService.updateCover(currentUserService.require(), file);
    }

    @GetMapping("/{username}")
    public UserProfileResponse getProfile(@PathVariable String username) {
        return userService.getProfile(username, currentUserService.orNull());
    }

    @PostMapping("/{username}/follow")
    public FollowResponse toggleFollow(@PathVariable String username) {
        return followService.toggleFollow(currentUserService.require(), username);
    }
}
