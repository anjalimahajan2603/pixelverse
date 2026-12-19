package com.pixelverse.service;

import com.pixelverse.dto.FollowDtos.FollowResponse;
import com.pixelverse.entity.Follow;
import com.pixelverse.entity.User;
import com.pixelverse.exception.ApiException;
import com.pixelverse.repository.FollowRepository;
import com.pixelverse.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
public class FollowService {

    private final FollowRepository followRepository;
    private final UserRepository userRepository;

    public FollowService(FollowRepository followRepository, UserRepository userRepository) {
        this.followRepository = followRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public FollowResponse toggleFollow(User follower, String username) {
        User target = userRepository.findByUsername(username)
                .orElseThrow(() -> ApiException.notFound("Creator not found: " + username));
        if (target.getId().equals(follower.getId())) {
            throw ApiException.badRequest("You cannot follow yourself");
        }

        Optional<Follow> existing = followRepository
                .findByFollowerIdAndFollowingId(follower.getId(), target.getId());
        boolean following;
        if (existing.isPresent()) {
            followRepository.delete(existing.get());
            following = false;
        } else {
            Follow follow = new Follow();
            follow.setFollower(userRepository.getReferenceById(follower.getId()));
            follow.setFollowing(target);
            followRepository.save(follow);
            following = true;
        }

        long followersCount = followRepository.countByFollowingId(target.getId());
        long followingCount = followRepository.countByFollowerId(target.getId());
        return new FollowResponse(following, followersCount, followingCount);
    }

    @Transactional(readOnly = true)
    public long countFollowers(Long userId) {
        return followRepository.countByFollowingId(userId);
    }

    @Transactional(readOnly = true)
    public long countFollowing(Long userId) {
        return followRepository.countByFollowerId(userId);
    }

    @Transactional(readOnly = true)
    public boolean isFollowing(Long followerId, Long followingId) {
        return followRepository.existsByFollowerIdAndFollowingId(followerId, followingId);
    }
}
