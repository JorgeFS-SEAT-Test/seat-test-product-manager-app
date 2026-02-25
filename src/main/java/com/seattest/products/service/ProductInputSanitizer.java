package com.seattest.products.service;

import com.seattest.products.dto.CreateProductRequest;
import org.springframework.stereotype.Component;

@Component
public class ProductInputSanitizer {

    public ProductDraft sanitize(CreateProductRequest request) {
        return new ProductDraft(
                normalizeText(request.getName()),
                request.getPrice(),
                normalizeText(request.getCategory())
        );
    }

    private String normalizeText(String rawText) {
        if (rawText == null) {
            return "";
        }
        return rawText.trim().replaceAll("\\s+", " ");
    }
}
