
package com.twiggy.backend.controller;

import com.twiggy.backend.model.Cart;
import com.twiggy.backend.model.FoodOrder;
import com.twiggy.backend.service.CommerceService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class CommerceController {

    private final CommerceService service;

    public CommerceController(CommerceService service) {
        this.service = service;
    }

    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of(
            "status", "ok",
            "service", "twiggy-commerce-api"
        );
    }

    @GetMapping("/restaurants")
    public List<Map<String, Object>> restaurants(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String city) {
        return service.searchRestaurants(q, city);
    }

    @GetMapping("/restaurants/{id}/menu")
    public List<Map<String, Object>> menu(@PathVariable String id) {
        return service.menu(id);
    }

    @PostMapping("/carts")
    public Cart createCart(
            @RequestHeader(value = "X-User-Id", defaultValue = "demo-user") String userId,
            @RequestBody Map<String, String> body) {
        return call(() -> service.createCart(userId, body.get("restaurantId")));
    }

    @PostMapping("/carts/{cartId}/items")
    public Cart addItem(
            @RequestHeader(value = "X-User-Id", defaultValue = "demo-user") String userId,
            @PathVariable String cartId,
            @RequestBody Map<String, Object> body) {
        return call(() -> service.addItem(
            userId,
            cartId,
            String.valueOf(body.get("dishId")),
            Integer.parseInt(String.valueOf(body.getOrDefault("quantity", 1)))
        ));
    }

    @GetMapping("/carts/{cartId}")
    public Cart getCart(
            @RequestHeader(value = "X-User-Id", defaultValue = "demo-user") String userId,
            @PathVariable String cartId) {
        return call(() -> service.getCart(userId, cartId));
    }

    @PostMapping("/orders")
    public FoodOrder placeOrder(
            @RequestHeader(value = "X-User-Id", defaultValue = "demo-user") String userId,
            @RequestBody Map<String, String> body) {
        return call(() -> service.placeOrder(userId, body.get("cartId")));
    }

    @GetMapping("/orders/{orderId}")
    public FoodOrder status(
            @RequestHeader(value = "X-User-Id", defaultValue = "demo-user") String userId,
            @PathVariable String orderId) {
        return call(() -> service.orderStatus(userId, orderId));
    }

    private <T> T call(java.util.concurrent.Callable<T> action) {
        try {
            return action.call();
        } catch (Exception e) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, e.getMessage()
            );
        }
    }
}
