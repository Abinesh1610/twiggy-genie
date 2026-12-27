package com.twiggy.backend.model;

import java.util.ArrayList;
import java.util.List;

public class Cart {
    public String id;
    public String userId;
    public String restaurantId;
    public List<CartItem> items = new ArrayList<>();
    public double total;

    public static class CartItem {
        public String dishId;
        public String name;
        public int quantity;
        public double unitPrice;
        public double lineTotal;
    }
}
