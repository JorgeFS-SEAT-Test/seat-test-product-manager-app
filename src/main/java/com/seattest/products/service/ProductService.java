package com.seattest.products.service;

import com.seattest.products.dto.CreateProductRequest;
import com.seattest.products.exception.ProductNotFoundException;
import com.seattest.products.model.Product;
import com.seattest.products.repository.ProductRepository;
import org.springframework.stereotype.Service;

import javax.annotation.PostConstruct;
import java.math.BigDecimal;
import java.util.List;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final ProductInputSanitizer productInputSanitizer;

    public ProductService(ProductRepository productRepository, ProductInputSanitizer productInputSanitizer) {
        this.productRepository = productRepository;
        this.productInputSanitizer = productInputSanitizer;
    }

    @PostConstruct
    void seedShelf() {
        seed("Laptop", "1299.00", "Electronics");
        seed("Standing Desk", "499.50", "Office");
        seed("Coffee Grinder", "89.90", "Kitchen");
        seed("Running Shoes", "120.00", "Sports");
    }

    private void seed(String name, String price, String category) {
        add(new CreateProductRequest(name, new BigDecimal(price), category));
    }

    public List<Product> list() {
        return productRepository.findAll();
    }

    public Product add(CreateProductRequest payload) {
        ProductDraft draft = productInputSanitizer.sanitize(payload);
        return productRepository.save(draft);
    }

    public void remove(Long id) {
        boolean wasRemoved = productRepository.deleteById(id);
        if (!wasRemoved) {
            throw new ProductNotFoundException(id);
        }
    }
}
