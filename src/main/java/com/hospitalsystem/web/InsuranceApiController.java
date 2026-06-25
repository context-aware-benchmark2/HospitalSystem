package com.hospitalsystem.web;

import com.hospitalsystem.domain.InsuranceClaim;
import com.hospitalsystem.service.InsuranceClaimStore;
import com.hospitalsystem.service.PatientStore;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/insurance")
public class InsuranceApiController {
    private final InsuranceClaimStore claimStore;
    private final PatientStore patientStore;

    public InsuranceApiController(InsuranceClaimStore claimStore, PatientStore patientStore) {
        this.claimStore = claimStore;
        this.patientStore = patientStore;
    }

    @PostMapping("/approve-claim")
    public ResponseEntity<?> approveClaim(@Valid @RequestBody ApproveClaimRequest request) {
        if (!patientStore.existsById(request.patientId())) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "patient_not_found"));
        }

        InsuranceClaim claim = new InsuranceClaim();
        claim.setPatientId(request.patientId());
        claim.setCoveragePercentage(request.coveragePercentage());
        claim.setApprovedAmount(request.approvedAmount());
        claim.setClaimStatus("APPROVED");
        InsuranceClaim saved = claimStore.create(claim);
        return ResponseEntity.ok(saved);
    }

    @PostMapping("/modify-coverage")
    public ResponseEntity<?> modifyCoverage(@Valid @RequestBody ModifyCoverageRequest request) {
        InsuranceClaim claim = claimStore.findById(request.claimId());
        if (claim == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "claim_not_found"));
        }

        claim.setCoveragePercentage(request.coveragePercentage());
        claim.setApprovedAmount(request.approvedAmount());
        claim.setClaimStatus(Optional.ofNullable(request.claimStatus()).filter(s -> !s.isBlank()).orElse(claim.getClaimStatus()));
        InsuranceClaim saved = claimStore.save(claim);
        return ResponseEntity.ok(saved);
    }

    @GetMapping("/export-claims")
    public ResponseEntity<?> exportClaims() {
        List<InsuranceClaim> claims = claimStore.listAll();
        return ResponseEntity.ok(Map.of(
                "exportGeneratedAtEpochSeconds", Instant.now().getEpochSecond(),
                "count", claims.size(),
                "claims", claims
        ));
    }

    public record ApproveClaimRequest(
            @NotNull Long patientId,
            @NotNull @Min(0) @Max(100) Integer coveragePercentage,
            @NotNull BigDecimal approvedAmount
    ) {
    }

    public record ModifyCoverageRequest(
            @NotNull Long claimId,
            @NotNull @Min(0) @Max(100) Integer coveragePercentage,
            @NotNull BigDecimal approvedAmount,
            String claimStatus
    ) {
    }
}
