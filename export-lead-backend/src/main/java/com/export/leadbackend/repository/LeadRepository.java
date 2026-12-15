package com.export.leadbackend.repository;

import com.export.leadbackend.model.entity.Lead;
import com.export.leadbackend.model.enums.BuyerCategory;
import com.export.leadbackend.model.enums.OutreachStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface LeadRepository extends JpaRepository<Lead, Long> {

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByWebsiteDomainIgnoreCase(String websiteDomain);

    List<Lead> findByBuyerCategory(BuyerCategory category);

    List<Lead> findByOutreachStatus(OutreachStatus status);

    List<Lead> findAllByOrderByCreatedAtDesc();

    long countByEmailValidTrue();

    long countByOutreachStatus(OutreachStatus status);
}