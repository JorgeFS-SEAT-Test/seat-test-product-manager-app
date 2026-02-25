package com.seattest.products.service;

import com.seattest.products.dto.CreateProductRequest;
import com.seattest.products.exception.ProductNotFoundException;
import com.seattest.products.model.Product;
import com.seattest.products.repository.InMemoryProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ProductServiceTest {

    private ProductService productService;

    @BeforeEach
    void setUp() {
        productService = new ProductService(new InMemoryProductRepository(), new ProductInputSanitizer());
        productService.seedShelf();
    }

    @Test
    void listReturnsSeededProductsSortedById() {
        List<Product> products = productService.list();

        assertEquals(4, products.size());
        assertTrue(products.get(0).getId() < products.get(1).getId());
        assertTrue(products.get(1).getId() < products.get(2).getId());
    }

    @Test
    void addNormalizesNameAndCategory() {
        CreateProductRequest request = new CreateProductRequest(
                "  Mechanical    Keyboard  ",
                new BigDecimal("149.90"),
                "  Office    Supplies "
        );

        Product created = productService.add(request);

        assertEquals("Mechanical Keyboard", created.getName());
        assertEquals("Office Supplies", created.getCategory());
        assertEquals(new BigDecimal("149.90"), created.getPrice());
    }

    @Test
    void removeThrowsWhenProductDoesNotExist() {
        assertThrows(ProductNotFoundException.class, () -> productService.remove(999L));
    }
}
