package com.pixelverse.controller;

import com.pixelverse.dto.DashboardDtos.DashboardResponse;
import com.pixelverse.security.CurrentUserService;
import com.pixelverse.service.DashboardService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;
    private final CurrentUserService currentUserService;

    public DashboardController(DashboardService dashboardService, CurrentUserService currentUserService) {
        this.dashboardService = dashboardService;
        this.currentUserService = currentUserService;
    }

    @GetMapping("/creator")
    public DashboardResponse creatorDashboard() {
        return dashboardService.getCreatorDashboard(currentUserService.require());
    }
}
