package com.pixelverse.repository;

import com.pixelverse.entity.PhotoRating;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface PhotoRatingRepository extends JpaRepository<PhotoRating, Long> {

    Optional<PhotoRating> findByPhotoIdAndUserId(Long photoId, Long userId);

    @Query("""
            select avg(r.creativity) as creativity,
                   avg(r.composition) as composition,
                   avg(r.lighting) as lighting,
                   avg(r.visualQuality) as visualQuality,
                   avg(r.overall) as overall,
                   count(r) as ratingCount
            from PhotoRating r
            where r.photo.id = :photoId
            """)
    RatingAggregate aggregateByPhotoId(@Param("photoId") Long photoId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from PhotoRating r where r.photo.id = :photoId")
    int deleteByPhotoId(@Param("photoId") Long photoId);

    interface RatingAggregate {
        Double getCreativity();

        Double getComposition();

        Double getLighting();

        Double getVisualQuality();

        Double getOverall();

        Long getRatingCount();
    }
}
