package com.export.leadbackend.service;

import com.export.leadbackend.model.entity.Lead;
import com.export.leadbackend.model.enums.OutreachStatus;
import com.export.leadbackend.repository.LeadRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.multipart.MultipartFile;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.*;

@Service
@RequiredArgsConstructor
public class LeadDiscoveryService {

    private final LeadRepository leadRepository;
    private final WebsiteScraperService scraperService;
    private final EmailValidatorService emailValidatorService;

    @Value("${serper.api.key}")
    private String serperApiKey;

    private final RestClient restClient = RestClient.create();

    private static final Set<String> DIRECTORY_DOMAINS = Set.of(
            "yelp.com", "yellowpages.com", "amazon.com", "etsy.com",
            "facebook.com", "instagram.com", "linkedin.com", "pinterest.com",
            "walmart.com", "ebay.com", "reddit.com", "youtube.com"
    );

    public record DiscoverySummary(
            int totalFound,
            int newlySaved,
            int duplicatesSkipped,
            List<Lead> savedLeads
    ) {}

    @SuppressWarnings("unchecked")
    public DiscoverySummary discoverBuyers(String productKeyword, String location, int limit) {
        String query = productKeyword + " showrooms stores wholesalers in " + location;

        Map<String, Object> requestBody = Map.of(
                "q", query,
                "num", Math.min(limit, 20)
        );

        Map<String, Object> response = restClient.post()
                .uri("https://google.serper.dev/search")
                .header("X-API-KEY", serperApiKey)
                .contentType(MediaType.APPLICATION_JSON)
                .body(requestBody)
                .retrieve()
                .body(Map.class);

        List<Map<String,Object>> organicResults = response != null && response.get("organic") != null
                ? (List) response.get("organic")
                : List.of();

        int newlySaved = 0;
        int duplicatesSkipped = 0;
        List<Lead> savedLeads = new ArrayList<>();

        for (Map<String, Object> item : organicResults) {
            String link = (String) item.get("link");
            String title = (String) item.get("title");
            String serperSnippet = (String) item.get("snippet");

            if (link == null) continue;

            String domain = scraperService.extractDomain(link);
            if (domain == null || isDirectorySite(domain)) continue;

            // Duplicate prevention by domain
            if (leadRepository.existsByWebsiteDomainIgnoreCase(domain)) {
                duplicatesSkipped++;
                continue;
            }

            // Scrape contact details from homepage + contact page
            WebsiteScraperService.ScrapedData scraped = scraperService.scrapeWebsite(link);
            String email = scraped.email();

            // Duplicate prevention by email
            if (email != null && leadRepository.existsByEmailIgnoreCase(email)) {
                duplicatesSkipped++;
                continue;
            }

            boolean isValidEmail = email != null && emailValidatorService.isValidEmail(email);
            OutreachStatus status = (email == null || !isValidEmail)
                    ? OutreachStatus.INVALID_EMAIL
                    : OutreachStatus.READY;

            String combinedSnippet = (serperSnippet != null ? serperSnippet + " | " : "")
                    + scraped.textSnippet();

            Lead lead = Lead.builder()
                    .companyName(cleanCompanyName(title, domain))
                    .email(email)
                    .phoneNumber(scraped.phoneNumber())
                    .websiteUrl(link)
                    .websiteDomain(domain)
                    .location(location)
                    .productKeyword(productKeyword)
                    .source("GOOGLE_SEARCH")
                    .websiteSnippet(combinedSnippet)
                    .emailValid(isValidEmail)
                    .outreachStatus(status)
                    .build();

            savedLeads.add(leadRepository.save(lead));
            newlySaved++;
        }

        return new DiscoverySummary(organicResults.size(), newlySaved, duplicatesSkipped, savedLeads);
    }

    public DiscoverySummary importFromCsv(MultipartFile file) {
        int totalRows = 0;
        int newlySaved = 0;
        int duplicatesSkipped = 0;
        List<Lead> savedLeads = new ArrayList<>();

        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8))) {

            String line;
            boolean isHeader = true;
            while ((line = reader.readLine()) != null) {
                if (isHeader) {
                    isHeader = false;
                    continue;
                }
                if (line.isBlank()) continue;
                totalRows++;

                // Expected CSV columns: companyName,contactName,email,phone,websiteUrl,location,productKeyword
                String[] cols = line.split(",", -1);
                String companyName = cols.length > 0 ? cols[0].trim() : "Unknown Company";
                String contactName = cols.length > 1 ? cols[1].trim() : null;
                String email = cols.length > 2 && !cols[2].isBlank() ? cols[2].trim().toLowerCase() : null;
                String phone = cols.length > 3 ? cols[3].trim() : null;
                String websiteUrl = cols.length > 4 ? cols[4].trim() : null;
                String location = cols.length > 5 ? cols[5].trim() : "USA";
                String keyword = cols.length > 6 ? cols[6].trim() : "Home Decor";

                String domain = websiteUrl != null ? scraperService.extractDomain(websiteUrl) : null;

                if ((email != null && leadRepository.existsByEmailIgnoreCase(email))
                        || (domain != null && leadRepository.existsByWebsiteDomainIgnoreCase(domain))) {
                    duplicatesSkipped++;
                    continue;
                }

                boolean isValidEmail = email != null && emailValidatorService.isValidEmail(email);

                Lead lead = Lead.builder()
                        .companyName(companyName)
                        .contactName(contactName)
                        .email(email)
                        .phoneNumber(phone)
                        .websiteUrl(websiteUrl)
                        .websiteDomain(domain)
                        .location(location)
                        .productKeyword(keyword)
                        .source("CSV_UPLOAD")
                        .websiteSnippet(companyName + " - " + keyword + " (" + location + ")")
                        .emailValid(isValidEmail)
                        .outreachStatus(isValidEmail ? OutreachStatus.READY : OutreachStatus.INVALID_EMAIL)
                        .build();

                savedLeads.add(leadRepository.save(lead));
                newlySaved++;
            }
        } catch (Exception e) {
            throw new RuntimeException("Failed to parse CSV file: " + e.getMessage(), e);
        }

        return new DiscoverySummary(totalRows, newlySaved, duplicatesSkipped, savedLeads);
    }

    private boolean isDirectorySite(String domain) {
        return DIRECTORY_DOMAINS.stream().anyMatch(domain::endsWith);
    }

    private String cleanCompanyName(String title, String domain) {
        if (title == null || title.isBlank()) return domain;
        String[] parts = title.split("[|\\-–:]");
        return parts[0].trim();
    }
}