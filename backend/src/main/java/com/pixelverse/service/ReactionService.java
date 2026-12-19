package com.pixelverse.service;

import com.pixelverse.dto.ReactionDtos.ReactionResponse;
import com.pixelverse.entity.Photo;
import com.pixelverse.entity.PhotoReaction;
import com.pixelverse.entity.ReactionType;
import com.pixelverse.entity.User;
import com.pixelverse.exception.ApiException;
import com.pixelverse.repository.PhotoReactionRepository;
import com.pixelverse.repository.PhotoRepository;
import com.pixelverse.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;

@Service
public class ReactionService {

    private final PhotoReactionRepository photoReactionRepository;
    private final PhotoRepository photoRepository;
    private final UserRepository userRepository;

    public ReactionService(PhotoReactionRepository photoReactionRepository,
                           PhotoRepository photoRepository,
                           UserRepository userRepository) {
        this.photoReactionRepository = photoReactionRepository;
        this.photoRepository = photoRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public ReactionResponse toggleReaction(User user, Long photoId, ReactionType type) {
        Photo photo = requirePhoto(photoId);
        Optional<PhotoReaction> existing = photoReactionRepository.findByUserIdAndPhotoId(user.getId(), photoId);
        String active;
        if (existing.isPresent()) {
            PhotoReaction reaction = existing.get();
            if (reaction.getType() == type) {
                photoReactionRepository.delete(reaction);
                active = null;
            } else {
                reaction.setType(type);
                photoReactionRepository.save(reaction);
                active = type.name();
            }
        } else {
            PhotoReaction reaction = new PhotoReaction();
            reaction.setUser(userRepository.getReferenceById(user.getId()));
            reaction.setPhoto(photo);
            reaction.setType(type);
            photoReactionRepository.save(reaction);
            active = type.name();
        }
        return buildResponse(photoId, active);
    }

    @Transactional(readOnly = true)
    public ReactionResponse getSummary(Long photoId, Long viewerId) {
        String active = null;
        if (viewerId != null) {
            active = photoReactionRepository.findByUserIdAndPhotoId(viewerId, photoId)
                    .map(reaction -> reaction.getType().name())
                    .orElse(null);
        }
        return buildResponse(photoId, active);
    }

    private ReactionResponse buildResponse(Long photoId, String active) {
        Map<String, Long> counts = new LinkedHashMap<>();
        long total = 0;
        for (ReactionType type : ReactionType.values()) {
            long count = photoReactionRepository.countByPhotoIdAndType(photoId, type);
            counts.put(type.name(), count);
            total += count;
        }
        return new ReactionResponse(counts, total, active);
    }

    private Photo requirePhoto(Long photoId) {
        return photoRepository.findById(photoId)
                .orElseThrow(() -> ApiException.notFound("Photo not found"));
    }
}
