package com.pixelverse.payment;

public record PaymentResult(boolean success, String reference, String message) {
}
