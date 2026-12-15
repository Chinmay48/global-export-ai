package com.export.leadbackend.service;

import com.export.leadbackend.model.entity.Lead;
import com.export.leadbackend.model.enums.BuyerCategory;
import com.export.leadbackend.repository.LeadRepository;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class GeminiClassificationService {

    private final LeadRepository leadRepository;
    private final ObjectMapper objectMapper;

    @Value("${gemini.api.key}")
    private String geminiApiKey;

    @Value("${gemini.api.model:gemini-2.5-flash}")
    private String geminiModel;

    private final RestClient restClient = RestClient.create();

    public List<Lead> classifyUnclassifiedLeads() {
        List<Lead> unclassified = leadRepository.findByBuyerCategory(BuyerCategory.UNCLASSIFIED);
        List<Lead> updatedLeads = new ArrayList<>();

        for (Lead lead : unclassified) {
            classifySingleLead(lead);
            updatedLeads.add(leadRepository.save(lead));
        }
        return updatedLeads;
    }

    public Lead classifyLeadById(Long leadId) {
        Lead lead = leadRepository.findById(leadId)
                .orElseThrow(() -> new RuntimeException("Lead not found with id: " + leadId));
        classifySingleLead(lead);
        return leadRepository.save(lead);
    }

    private void classifySingleLead(Lead lead) {
        String prompt = """
                You are a B2B export lead-qualification assistant for an Indian exporter of "%s".
                Analyze the following potential buyer lead and classify it into ONE of these exact categories:
                - B2B_WHOLESALER (bulk distributor, importer, wholesale supplier)
                - B2B_RETAILER (retail store, showroom, boutique, wellness/yoga studio, gift shop)
                - INDIVIDUAL (personal blog, solo practitioner not buying inventory, individual consumer)
                - IRRELEVANT (news site, directory, unrelated business)

                Lead Details:
                Company Name: %s
                Website: %s
                Location: %s
                Snippet: %s

                Respond strictly in valid JSON with this exact schema:
                {
                  "category": "B2B_WHOLESALER | B2B_RETAILER | INDIVIDUAL | IRRELEVANT",
                  "confidence": 0.0 to 1.0,
                  "reasoning": "One concise sentence explaining why"
                }
                """.formatted(
                lead.getProductKeyword() != null ? lead.getProductKeyword() : "home decor & singing bowls",
                lead.getCompanyName(),
                lead.getWebsiteUrl() != null ? lead.getWebsiteUrl() : "N/A",
                lead.getLocation() != null ? lead.getLocation() : "USA",
                lead.getWebsiteSnippet() != null ? lead.getWebsiteSnippet() : "No description available"
        );

        String url = "https://generativelanguage.googleapis.com/v1beta/models/"
                + geminiModel + ":generateContent?key=" + geminiApiKey;

        Map<String, Object> requestBody = Map.of(
                "contents", List.of(
                        Map.of("parts", List.of(Map.of("text", prompt)))
                ),
                "generationConfig", Map.of(
                        "responseMimeType", "application/json",
                        "temperature", 0.1
                )
        );

        try {
            String rawResponse = restClient.post()
                    .uri(url)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(requestBody)
                    .retrieve()
                    .body(String.class);

            JsonNode root = objectMapper.readTree(rawResponse);
            String jsonText = root.path("candidates")
                    .get(0)
                    .path("content")
                    .path("parts")
                    .get(0)
                    .path("text")
                    .asText();

            JsonNode classification = objectMapper.readTree(jsonText);
            String categoryStr = classification.path("category").asText("IRRELEVANT").trim().toUpperCase();
            double confidence = classification.path("confidence").asDouble(0.5);
            String reasoning = classification.path("reasoning").asText("Classified by Gemini AI");

            lead.setBuyerCategory(parseCategory(categoryStr));
            lead.setAiConfidence(confidence);
            lead.setAiReasoning(reasoning);

        } catch (Exception e) {
            lead.setBuyerCategory(BuyerCategory.IRRELEVANT);
            lead.setAiConfidence(0.0);
            lead.setAiReasoning("Classification failed: " + e.getMessage());
        }
    }

    private BuyerCategory parseCategory(String value) {
        try {
            return BuyerCategory.valueOf(value);
        } catch (IllegalArgumentException e) {
            return BuyerCategory.IRRELEVANT;
        }
    }
}