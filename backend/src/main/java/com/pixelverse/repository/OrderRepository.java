package com.pixelverse.repository;

import com.pixelverse.entity.Order;
import com.pixelverse.entity.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {

    List<Order> findByBuyerIdAndStatusOrderByCreatedAtDesc(Long buyerId, OrderStatus status);

    Optional<Order> findFirstByBuyerIdAndPhotoIdAndStatusOrderByCreatedAtDesc(Long buyerId,
                                                                             Long photoId,
                                                                             OrderStatus status);

    boolean existsByBuyerIdAndPhotoIdAndStatus(Long buyerId, Long photoId, OrderStatus status);

    boolean existsByPhotoId(Long photoId);

    long countBySellerIdAndStatus(Long sellerId, OrderStatus status);

    List<Order> findTop10BySellerIdOrderByCreatedAtDesc(Long sellerId);

    @Query("""
            select coalesce(sum(o.amount), 0) from Order o
            where o.seller.id = :sellerId and o.status = :status
            """)
    BigDecimal sumEarnings(@Param("sellerId") Long sellerId, @Param("status") OrderStatus status);
}
