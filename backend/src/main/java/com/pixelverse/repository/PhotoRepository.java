package com.pixelverse.repository;

import com.pixelverse.entity.Category;
import com.pixelverse.entity.Photo;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface PhotoRepository extends JpaRepository<Photo, Long> {

    Page<Photo> findByCategory(Category category, Pageable pageable);

    @Query("""
            select p from Photo p
            where lower(p.title) like lower(concat('%', :search, '%'))
               or lower(coalesce(p.description, '')) like lower(concat('%', :search, '%'))
               or lower(coalesce(p.tags, '')) like lower(concat('%', :search, '%'))
            """)
    Page<Photo> search(@Param("search") String search, Pageable pageable);

    @Query("""
            select p from Photo p
            where p.category = :category
              and (lower(p.title) like lower(concat('%', :search, '%'))
               or lower(coalesce(p.description, '')) like lower(concat('%', :search, '%'))
               or lower(coalesce(p.tags, '')) like lower(concat('%', :search, '%')))
            """)
    Page<Photo> searchByCategory(@Param("category") Category category,
                                 @Param("search") String search,
                                 Pageable pageable);

    List<Photo> findByOwnerIdOrderByCreatedAtDesc(Long ownerId);

    long countByOwnerId(Long ownerId);

    @Query("""
            select coalesce(sum(coalesce(p.originalSizeKB, 0) - coalesce(p.compressedSizeKB, 0)), 0)
            from Photo p where p.owner.id = :ownerId
            """)
    long sumStorageSavedKBByOwnerId(@Param("ownerId") Long ownerId);

    @Query(value = """
            select p from Photo p
            where (:category is null or p.category = :category)
              and (:search is null
                   or lower(p.title) like lower(concat('%', :search, '%'))
                   or lower(coalesce(p.description, '')) like lower(concat('%', :search, '%'))
                   or lower(coalesce(p.tags, '')) like lower(concat('%', :search, '%')))
            order by (select count(r) from PhotoReaction r where r.photo = p) desc, p.createdAt desc
            """,
            countQuery = """
                    select count(p) from Photo p
                    where (:category is null or p.category = :category)
                      and (:search is null
                           or lower(p.title) like lower(concat('%', :search, '%'))
                           or lower(coalesce(p.description, '')) like lower(concat('%', :search, '%'))
                           or lower(coalesce(p.tags, '')) like lower(concat('%', :search, '%')))
                    """)
    Page<Photo> findMostAppreciated(@Param("category") Category category,
                                    @Param("search") String search,
                                    Pageable pageable);
}
