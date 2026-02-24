package com.seattest.products.service;

import com.seattest.products.dto.CreateProductRequest;
import com.seattest.products.exception.ProductNotFoundException;
import com.seattest.products.model.Product;
import org.springframework.stereotype.Service;

import javax.annotation.PostConstruct;
import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicLong;
import java.util.stream.Collectors;

@Service
public class ProductService {

    private final List<Product> productShelf = new CopyOnWriteArrayList<>();
    private final AtomicLong nextId = new AtomicLong(0);

    @PostConstruct
    void seedShelf() {
        add(new CreateProductRequest("Laptop", new BigDecimal("1299.00"), "Electronics"));
        add(new CreateProductRequest("Standing Desk", new BigDecimal("499.50"), "Office"));
        add(new CreateProductRequest("Coffee Grinder", new BigDecimal("89.90"), "Kitchen"));
        add(new CreateProductRequest("Running Shoes", new BigDecimal("120.00"), "Sports"));
    }

    public List<Product> list() {
        return productShelf.stream()
                .sorted(Comparator.comparing(Product::getId))
                .collect(Collectors.toList());
    }

    public Product add(CreateProductRequest payload) {
        Product item = new Product(
                nextId.incrementAndGet(),
                payload.getName().trim(),
                payload.getPrice(),
                payload.getCategory().trim()
        );

        productShelf.add(item);
        return item;
    }

    public void remove(Long id) {
        boolean wasRemoved = productShelf.removeIf(item -> item.getId().equals(id));
        if (!wasRemoved) {
            throw new ProductNotFoundException(id);
        }
    }
}
