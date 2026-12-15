package com.export.leadbackend.service;

import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class WebsiteScraperService {

    private static final Pattern EMAIL_PATTERN = Pattern.compile(
            "[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,6}"
    );

    private static final Pattern PHONE_PATTERN = Pattern.compile(
            "(\\+?1[-.\\s]?)?\\(?\\d{3}\\)?[-.\\s]?\\d{3}[-.\\s]?\\d{4}"
    );

    private static final Set<String> IGNORED_EMAIL_KEYWORDS = Set.of(
            "example.com", "domain.com", "sentry.io", "wixpress.com",
            "wordpress.com", "shopify.com", ".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp"
    );

    public record ScrapedData(
            String email,
            String phoneNumber,
            String textSnippet
    ) {}

    public ScrapedData scrapeWebsite(String url) {
        Set<String> foundEmails = new LinkedHashSet<>();
        Set<String> foundPhones = new LinkedHashSet<>();
        StringBuilder snippetBuilder = new StringBuilder();

        try {
            Document homeDoc = fetchPage(url);
            if (homeDoc != null) {
                extractFromDocument(homeDoc, foundEmails, foundPhones);
                String metaDesc = homeDoc.select("meta[name=description]").attr("content");
                String title = homeDoc.title();
                String bodyText = homeDoc.body() != null ? homeDoc.body().text() : "";

                snippetBuilder.append(title).append(" | ").append(metaDesc).append(" | ");
                snippetBuilder.append(bodyText, 0, Math.min(bodyText.length(), 600));

                // Look for a Contact page link on the homepage and scrape it too
                String contactUrl = findContactPageUrl(homeDoc, url);
                if (contactUrl != null && !contactUrl.equalsIgnoreCase(url)) {
                    Document contactDoc = fetchPage(contactUrl);
                    if (contactDoc != null) {
                        extractFromDocument(contactDoc, foundEmails, foundPhones);
                    }
                }
            }
        } catch (Exception ignored) {
            // Skip unreachable websites gracefully
        }

        String bestEmail = foundEmails.stream().findFirst().orElse(null);
        String bestPhone = foundPhones.stream().findFirst().orElse(null);
        return new ScrapedData(bestEmail, bestPhone, snippetBuilder.toString().trim());
    }

    private Document fetchPage(String url) {
        try {
            return Jsoup.connect(url)
                    .userAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36")
                    .timeout(5000)
                    .followRedirects(true)
                    .get();
        } catch (Exception e) {
            return null;
        }
    }

    private void extractFromDocument(Document doc, Set<String> emails, Set<String> phones) {
        // 1. Check mailto: links first (highest accuracy)
        for (Element link : doc.select("a[href^=mailto:]")) {
            String raw = link.attr("href").replaceFirst("(?i)^mailto:", "").split("\\?")[0].trim();
            if (isCleanEmail(raw)) {
                emails.add(raw.toLowerCase());
            }
        }

        // 2. Scan visible text for emails and US phone numbers
        String text = doc.text();
        Matcher emailMatcher = EMAIL_PATTERN.matcher(text);
        while (emailMatcher.find()) {
            String candidate = emailMatcher.group().trim();
            if (isCleanEmail(candidate)) {
                emails.add(candidate.toLowerCase());
            }
        }

        Matcher phoneMatcher = PHONE_PATTERN.matcher(text);
        while (phoneMatcher.find()) {
            phones.add(phoneMatcher.group().trim());
        }
    }

    private String findContactPageUrl(Document doc, String baseUrl) {
        for (Element link : doc.select("a[href]")) {
            String href = link.attr("abs:href");
            String text = link.text().toLowerCase();
            if ((href.toLowerCase().contains("contact") || text.contains("contact"))
                    && href.startsWith("http")) {
                return href;
            }
        }
        return null;
    }

    private boolean isCleanEmail(String email) {
        if (email == null || email.isBlank() || email.length() > 100) {
            return false;
        }
        String lower = email.toLowerCase();
        for (String bad : IGNORED_EMAIL_KEYWORDS) {
            if (lower.contains(bad)) {
                return false;
            }
        }
        return true;
    }

    public String extractDomain(String url) {
        try {
            URI uri = new URI(url);
            String host = uri.getHost();
            if (host == null) return null;
            return host.startsWith("www.") ? host.substring(4).toLowerCase() : host.toLowerCase();
        } catch (Exception e) {
            return null;
        }
    }
}