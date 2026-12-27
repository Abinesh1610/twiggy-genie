package com.twiggy.backend.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.twiggy.backend.model.Cart;
import com.twiggy.backend.model.FoodOrder;
import jakarta.annotation.PostConstruct;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.io.InputStream;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Service
public class CommerceService {
    private final ObjectMapper mapper;
    private List<Map<String,Object>> restaurants = new ArrayList<>();
    private List<Map<String,Object>> dishes = new ArrayList<>();
    private final Map<String,Cart> carts = new ConcurrentHashMap<>();
    private final Map<String,FoodOrder> orders = new ConcurrentHashMap<>();

    public CommerceService(ObjectMapper mapper) { this.mapper = mapper; }

    @PostConstruct
    void load() throws Exception {
        try (InputStream in = new ClassPathResource("data/restaurants.json").getInputStream()) {
            restaurants = mapper.readValue(in, new TypeReference<>() {});
        }
        try (InputStream in = new ClassPathResource("data/dishes.json").getInputStream()) {
            dishes = mapper.readValue(in, new TypeReference<>() {});
        }
    }

    public List<Map<String,Object>> searchRestaurants(String q, String city) {
        String query = q == null ? "" : q.toLowerCase();
        String c = city == null ? "" : city.toLowerCase();
        return restaurants.stream().filter(r ->
            (query.isBlank() || String.valueOf(r.get("name")).toLowerCase().contains(query)
             || String.valueOf(r.get("cuisine")).toLowerCase().contains(query)
             || String.valueOf(r.get("description")).toLowerCase().contains(query))
            && (c.isBlank() || String.valueOf(r.get("city")).toLowerCase().contains(c))
        ).collect(Collectors.toList());
    }

    public List<Map<String,Object>> menu(String restaurantId) {
        return dishes.stream().filter(d -> restaurantId.equals(String.valueOf(d.get("restaurant_id"))))
            .collect(Collectors.toList());
    }

    public Cart createCart(String userId, String restaurantId) {
        if (restaurants.stream().noneMatch(r -> restaurantId.equals(String.valueOf(r.get("id")))))
            throw new IllegalArgumentException("Restaurant not found: " + restaurantId);
        Cart cart = new Cart();
        cart.id = UUID.randomUUID().toString();
        cart.userId = userId;
        cart.restaurantId = restaurantId;
        carts.put(cart.id, cart);
        return cart;
    }

    public Cart addItem(String userId, String cartId, String dishId, int quantity) {
        if (quantity < 1 || quantity > 20) throw new IllegalArgumentException("Quantity must be 1 to 20");
        Cart cart = ownedCart(userId, cartId);
        Map<String,Object> dish = dishes.stream().filter(d -> dishId.equals(String.valueOf(d.get("id")))).findFirst()
            .orElseThrow(() -> new IllegalArgumentException("Dish not found"));
        if (!cart.restaurantId.equals(String.valueOf(dish.get("restaurant_id"))))
            throw new IllegalArgumentException("A cart can contain dishes from one restaurant only");
        if (Boolean.FALSE.equals(dish.get("is_available"))) throw new IllegalArgumentException("Dish unavailable");
        Cart.CartItem item = cart.items.stream().filter(i -> i.dishId.equals(dishId)).findFirst().orElse(null);
        if (item == null) {
            item = new Cart.CartItem();
            item.dishId = dishId; item.name = String.valueOf(dish.get("name"));
            item.quantity = 0; item.unitPrice = Double.parseDouble(String.valueOf(dish.get("price")));
            cart.items.add(item);
        }
        item.quantity += quantity;
        item.lineTotal = item.quantity * item.unitPrice;
        recalculate(cart);
        return cart;
    }

    public Cart getCart(String userId, String cartId) { return ownedCart(userId, cartId); }

    public FoodOrder placeOrder(String userId, String cartId) {
        Cart cart = ownedCart(userId, cartId);
        if (cart.items.isEmpty()) throw new IllegalArgumentException("Cart is empty");
        FoodOrder order = new FoodOrder();
        order.id = "ORD-" + UUID.randomUUID().toString().substring(0,8).toUpperCase();
        order.userId = userId; order.cartId = cartId; order.total = cart.total;
        order.status = "CONFIRMED"; order.createdAt = Instant.now();
        orders.put(order.id, order);
        return order;
    }

    public FoodOrder orderStatus(String userId, String orderId) {
        FoodOrder order = Optional.ofNullable(orders.get(orderId)).orElseThrow(() -> new IllegalArgumentException("Order not found"));
        if (!order.userId.equals(userId)) throw new IllegalArgumentException("Order does not belong to this user");
        return order;
    }

    private Cart ownedCart(String userId, String cartId) {
        Cart cart = Optional.ofNullable(carts.get(cartId)).orElseThrow(() -> new IllegalArgumentException("Cart not found"));
        if (!cart.userId.equals(userId)) throw new IllegalArgumentException("Cart does not belong to this user");
        return cart;
    }
    private void recalculate(Cart cart) { cart.total = cart.items.stream().mapToDouble(i -> i.lineTotal).sum(); }
}
