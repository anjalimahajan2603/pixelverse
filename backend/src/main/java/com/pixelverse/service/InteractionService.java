package com.pixelverse.service;

import com.pixelverse.dto.PhotoDtos.LikeResponse;
import com.pixelverse.entity.Photo;
import com.pixelverse.entity.PhotoLike;
import com.pixelverse.entity.User;
import com.pixelverse.exception.ApiException;
import com.pixelverse.repository.PhotoLikeRepository;
import com.pixelverse.repository.PhotoRepository;
import com.pixelverse.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
public class InteractionService {

    private final PhotoRepository photoRepository;
    private final PhotoLikeRepository photoLikeRepository;
    private final UserRepository userRepository;

    public InteractionService(PhotoRepository photoRepository,
                              PhotoLikeRepository photoLikeRepository,
                              UserRepository userRepository) {
        this.photoRepository = photoRepository;
        this.photoLikeRepository = photoLikeRepository;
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

    private Photo requirePhoto(Long photoId) {
        return photoRepository.findById(photoId)
                .orElseThrow(() -> ApiException.notFound("Photo not found"));
    }
}
