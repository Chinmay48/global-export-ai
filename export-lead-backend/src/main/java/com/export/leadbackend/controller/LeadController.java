package com.export.leadbackend.controller;

import com.export.leadbackend.dto.DashboardStatsResponse;
import com.export.leadbackend.dto.DiscoverRequest;
import com.export.leadbackend.model.entity.Lead;
import com.export.leadbackend.model.enums.BuyerCategory;
import com.export.leadbackend.model.enums.OutreachStatus;
import com.export.leadbackend.repository.LeadRepository;
import com.export.leadbackend.service.GeminiClassificationService;
import com.export.leadbackend.service.LeadDiscoveryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/leads")
@RequiredArgsConstructor
public class LeadController {

    private final LeadRepository leadRepository;
    private final LeadDiscoveryService leadDiscoveryService;
    private final GeminiClassificationService geminiClassificationService;

    @GetMapping
    public ResponseEntity<List<Lead>> getAllLeads(
            @RequestParam(required = false) BuyerCategory category,
            @RequestParam(required = false) OutreachStatus status
    ) {
        if (category != null) {
            return ResponseEntity.ok(leadRepository.findByBuyerCategory(category));
        }
        if (status != null) {
            return ResponseEntity.ok(leadRepository.findByOutreachStatus(status));
        }
        return ResponseEntity.ok(leadRepository.findAllByOrderByCreatedAtDesc());
    }

    @GetMapping("/stats")
    public ResponseEntity<DashboardStatsResponse> getDashboardStats() {
        long total = leadRepository.count();
        long validEmails = leadRepository.countByEmailValidTrue();
        long b2bCount = leadRepository.findByBuyerCategory(BuyerCategory.B2B_WHOLESALER).size()
                + leadRepository.findByBuyerCategory(BuyerCategory.B2B_RETAILER).size();
        long sent = leadRepository.countByOutreachStatus(OutreachStatus.SENT);
        long readyOrPending = leadRepository.countByOutreachStatus(OutreachStatus.READY)
                + leadRepository.countByOutreachStatus(OutreachStatus.PENDING);
        long failedOrInvalid = leadRepository.countByOutreachStatus(OutreachStatus.FAILED)
                + leadRepository.countByOutreachStatus(OutreachStatus.INVALID_EMAIL);

        return ResponseEntity.ok(new DashboardStatsResponse(
                total, validEmails, b2bCount, sent, readyOrPending, failedOrInvalid
        ));
    }

    @PostMapping("/discover")
    public ResponseEntity<LeadDiscoveryService.DiscoverySummary> discoverLeads(
            @Valid @RequestBody DiscoverRequest request
    ) {
        int limit = request.limit() != null && request.limit() > 0 ? request.limit() : 10;
        return ResponseEntity.ok(
                leadDiscoveryService.discoverBuyers(request.productKeyword(), request.location(), limit)
        );
    }

    @PostMapping(value = "/upload-csv", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<LeadDiscoveryService.DiscoverySummary> uploadCsv(
            @RequestParam("file") MultipartFile file
    ) {
        return ResponseEntity.ok(leadDiscoveryService.importFromCsv(file));
    }

    @PostMapping("/classify")
    public ResponseEntity<List<Lead>> classifyAllUnclassified() {
        return ResponseEntity.ok(geminiClassificationService.classifyUnclassifiedLeads());
    }

    @PostMapping("/{id}/classify")
    public ResponseEntity<Lead> classifySingle(@PathVariable Long id) {
        return ResponseEntity.ok(geminiClassificationService.classifyLeadById(id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteLead(@PathVariable Long id) {
        leadRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}