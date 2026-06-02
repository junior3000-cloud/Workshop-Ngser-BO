package com.ngser.workshop.bo.controller.backoffice;

import com.ngser.workshop.bo.dto.badge.BadgeScanRequest;
import com.ngser.workshop.bo.dto.badge.BadgeScanResponse;
import com.ngser.workshop.bo.service.BadgeService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/backoffice/badge")
@RequiredArgsConstructor
public class BadgeController {

    private final BadgeService badgeService;

    @PostMapping("/scan")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'HOST')")
    public ResponseEntity<BadgeScanResponse> scan(@Valid @RequestBody BadgeScanRequest request) {
        return ResponseEntity.ok(badgeService.scan(request));
    }
}
