package com.pixelverse.repository;

import com.pixelverse.entity.PhotoLike;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface PhotoLikeRepository extends JpaRepository<PhotoLike, Long> {

    Optional<PhotoLike> findByUserIdAndPhotoId(Long userId, Long photoId);

    boolean existsByUserIdAndPhotoId(Long userId, Long photoId);

    long countByPhotoId(Long photoId);

    @Query("select count(l) from PhotoLike l where l.photo.owner.id = :ownerId")
    long countByPhotoOwnerId(@Param("ownerId") Long ownerId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from PhotoLike l where l.photo.id = :photoId")
    int deleteByPhotoId(@Param("photoId") Long photoId);
}
