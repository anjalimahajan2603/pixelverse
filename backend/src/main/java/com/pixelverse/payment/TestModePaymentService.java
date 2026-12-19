package com.pixelverse.payment;

import com.pixelverse.entity.Order;
import org.springframework.stereotype.Service;

import java.util.Locale;
import java.util.UUID;

@Service
public class TestModePaymentService implements PaymentService {

    @Override
    public PaymentResult initiate(Order order) {
        return new PaymentResult(true, "TEST-INIT-" + shortId(), "Test-mode payment initialized");
    }

    @Override
    public PaymentResult confirm(Order order) {
        return new PaymentResult(true, "TEST-PAID-" + shortId(), "Test-mode payment completed");
    }

    private String shortId() {
        return UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT);
    }
}
