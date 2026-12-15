package com.export.leadbackend.dto;

import jakarta.validation.constraints.NotBlank;

public record DiscoverRequest(
        @NotBlank(message = "Product keyword is required")
        String productKeyword,

        @NotBlank(message = "Location is required")
        String location,

        Integer limit
) {}