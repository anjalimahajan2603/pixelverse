package com.pixelverse.repository;

import com.pixelverse.entity.PhotoReaction;
import com.pixelverse.entity.ReactionType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface PhotoReactionRepository extends JpaRepository<PhotoReaction, Long> {

    Optional<PhotoReaction> findByUserIdAndPhotoId(Long userId, Long photoId);

    long countByPhotoId(Long photoId);

    long countByPhotoIdAndType(Long photoId, ReactionType type);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from PhotoReaction r where r.photo.id = :photoId")
    int deleteByPhotoId(@Param("photoId") Long photoId);
}
