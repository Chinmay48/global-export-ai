package com.export.leadbackend.service;

import com.export.leadbackend.model.entity.EmailLog;
import com.export.leadbackend.model.entity.Lead;
import com.export.leadbackend.model.enums.OutreachStatus;
import com.export.leadbackend.repository.EmailLogRepository;
import com.export.leadbackend.repository.LeadRepository;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class EmailOutreachService {

    private final JavaMailSender mailSender;
    private final LeadRepository leadRepository;
    private final EmailLogRepository emailLogRepository;

    @Value("${spring.mail.username}")
    private String senderEmail;

    public record CampaignResult(
            int totalRequested,
            int sentCount,
            int skippedCount,
            int failedCount,
            List<EmailLog> logs
    ) {}

    public CampaignResult sendBulkOutreach(
            List<Long> leadIds,
            String subjectTemplate,
            String bodyTemplate,
            MultipartFile catalogPdf
    ) {
        int sentCount = 0;
        int skippedCount = 0;
        int failedCount = 0;
        List<EmailLog> logs = new ArrayList<>();

        byte[] pdfBytes = null;
        String pdfFilename = null;
        try {
            if (catalogPdf != null && !catalogPdf.isEmpty()) {
                pdfBytes = catalogPdf.getBytes();
                pdfFilename = catalogPdf.getOriginalFilename() != null
                        ? catalogPdf.getOriginalFilename()
                        : "Product_Catalog.pdf";
            }
        } catch (Exception e) {
            throw new RuntimeException("Failed to read PDF attachment: " + e.getMessage(), e);
        }

        List<Lead> leads = leadRepository.findAllById(leadIds);

        for (Lead lead : leads) {
            // 1. Prevent duplicate outreach or sending to invalid/missing emails
            if (lead.getOutreachStatus() == OutreachStatus.SENT
                    || !lead.isEmailValid()
                    || lead.getEmail() == null) {
                skippedCount++;
                continue;
            }

            String personalizedSubject = personalizeText(subjectTemplate, lead);
            String personalizedBody = personalizeText(bodyTemplate, lead);

            try {
                MimeMessage message = mailSender.createMimeMessage();
                MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

                helper.setFrom(senderEmail);
                helper.setTo(lead.getEmail());
                helper.setSubject(personalizedSubject);
                helper.setText(personalizedBody, false);

                if (pdfBytes != null && pdfFilename != null) {
                    helper.addAttachment(pdfFilename, new ByteArrayResource(pdfBytes));
                }

                mailSender.send(message);

                lead.setOutreachStatus(OutreachStatus.SENT);
                leadRepository.save(lead);

                EmailLog log = EmailLog.builder()
                        .lead(lead)
                        .recipientEmail(lead.getEmail())
                        .subject(personalizedSubject)
                        .bodyPreview(personalizedBody.substring(0, Math.min(personalizedBody.length(), 250)))
                        .attachmentName(pdfFilename)
                        .status("SENT")
                        .build();

                logs.add(emailLogRepository.save(log));
                sentCount++;

                // Small delay between emails to avoid Gmail SMTP rate-limit / spam flags
                Thread.sleep(1500);

            } catch (Exception e) {
                lead.setOutreachStatus(OutreachStatus.FAILED);
                leadRepository.save(lead);

                EmailLog log = EmailLog.builder()
                        .lead(lead)
                        .recipientEmail(lead.getEmail())
                        .subject(personalizedSubject)
                        .bodyPreview(personalizedBody.substring(0, Math.min(personalizedBody.length(), 250)))
                        .attachmentName(pdfFilename)
                        .status("FAILED")
                        .errorMessage(e.getMessage())
                        .build();

                logs.add(emailLogRepository.save(log));
                failedCount++;
            }
        }

        return new CampaignResult(leadIds.size(), sentCount, skippedCount, failedCount, logs);
    }

    private String personalizeText(String template, Lead lead) {
        String contact = (lead.getContactName() != null && !lead.getContactName().isBlank())
                ? lead.getContactName()
                : "Purchasing Team";
        String company = lead.getCompanyName() != null ? lead.getCompanyName() : "your store";
        String product = lead.getProductKeyword() != null ? lead.getProductKeyword() : "handcrafted products";
        String location = lead.getLocation() != null ? lead.getLocation() : "your area";

        return template
                .replace("{{companyName}}", company)
                .replace("{{contactName}}", contact)
                .replace("{{product}}", product)
                .replace("{{location}}", location);
    }
}