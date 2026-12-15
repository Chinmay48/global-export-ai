package com.export.leadbackend.model.entity;

import com.export.leadbackend.model.enums.BuyerCategory;
import com.export.leadbackend.model.enums.OutreachStatus;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "leads",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_lead_email", columnNames = "email"),
                @UniqueConstraint(name = "uk_lead_domain", columnNames = "website_domain")
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Lead {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String companyName;

    private String contactName;

    @Column(name = "email", unique = true)
    private String email;

    private String phoneNumber;

    private String websiteUrl;

    @Column(name = "website_domain", unique = true)
    private String websiteDomain;

    private String location;

    private String productKeyword;

    private String source; // e.g., "GOOGLE_SEARCH", "CSV_UPLOAD"

    @Column(columnDefinition = "TEXT")
    private String websiteSnippet;

    private boolean emailValid;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private BuyerCategory buyerCategory = BuyerCategory.UNCLASSIFIED;

    private Double aiConfidence;

    @Column(columnDefinition = "TEXT")
    private String aiReasoning;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private OutreachStatus outreachStatus = OutreachStatus.PENDING;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;
}