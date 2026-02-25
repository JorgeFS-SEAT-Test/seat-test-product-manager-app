package com.seattest.products.repository;

import com.seattest.products.model.Product;
import com.seattest.products.service.ProductDraft;

import java.util.List;

public interface ProductRepository {

    List<Product> findAll();

    Product save(ProductDraft draft);

    boolean deleteById(Long id);
}
