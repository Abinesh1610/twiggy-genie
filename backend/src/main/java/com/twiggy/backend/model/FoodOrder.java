package com.twiggy.backend.model;

import java.time.Instant;

public class FoodOrder {
    public String id;
    public String userId;
    public String cartId;
    public String status;
    public double total;
    public Instant createdAt;
}
