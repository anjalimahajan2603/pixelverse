package com.pixelverse.payment;

import com.pixelverse.entity.Order;

public interface PaymentService {

    PaymentResult initiate(Order order);

    PaymentResult confirm(Order order);
}
