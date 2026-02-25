package com.seattest.products.repository;

import com.seattest.products.model.Product;
import com.seattest.products.service.ProductDraft;
import org.springframework.stereotype.Repository;

import java.util.Comparator;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicLong;
import java.util.stream.Collectors;

@Repository
public class InMemoryProductRepository implements ProductRepository {

    private final List<Product> productShelf = new CopyOnWriteArrayList<>();
    private final AtomicLong nextId = new AtomicLong(0);

    @Override
    public List<Product> findAll() {
        return productShelf.stream()
                .sorted(Comparator.comparing(Product::getId))
                .collect(Collectors.toList());
    }

    @Override
    public Product save(ProductDraft draft) {
        Product product = new Product(
                nextId.incrementAndGet(),
                draft.getName(),
                draft.getPrice(),
                draft.getCategory()
        );

        productShelf.add(product);
        return product;
    }

    @Override
    public boolean deleteById(Long id) {
        return productShelf.removeIf(item -> item.getId().equals(id));
    }
}
