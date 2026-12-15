package com.export.leadbackend.dto;

public record DashboardStatsResponse(
        long totalLeads,
        long validEmails,
        long b2bBuyers,
        long emailsSent,
        long pendingOrReady,
        long failedOrInvalid
) {}