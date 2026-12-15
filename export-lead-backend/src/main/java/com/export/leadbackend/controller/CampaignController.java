package com.export.leadbackend.controller;

import com.export.leadbackend.model.entity.EmailLog;
import com.export.leadbackend.repository.EmailLogRepository;
import com.export.leadbackend.service.EmailOutreachService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/campaigns")
@RequiredArgsConstructor
public class CampaignController {

    private final EmailOutreachService emailOutreachService;
    private final EmailLogRepository emailLogRepository;

    @PostMapping(value = "/send", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<EmailOutreachService.CampaignResult> sendCampaign(
            @RequestParam("leadIds") List<Long> leadIds,
            @RequestParam("subject") String subject,
            @RequestParam("body") String body,
            @RequestParam(value = "catalogPdf", required = false) MultipartFile catalogPdf
    ) {
        return ResponseEntity.ok(
                emailOutreachService.sendBulkOutreach(leadIds, subject, body, catalogPdf)
        );
    }

    @GetMapping("/logs")
    public ResponseEntity<List<EmailLog>> getEmailLogs() {
        return ResponseEntity.ok(emailLogRepository.findAllByOrderBySentAtDesc());
    }
}