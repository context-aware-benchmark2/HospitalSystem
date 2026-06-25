package com.hospitalsystem.repo;

import com.hospitalsystem.domain.InsuranceClaim;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface InsuranceClaimRepository extends JpaRepository<InsuranceClaim, Long> {
    List<InsuranceClaim> findByPatientIdOrderByCreatedAtDesc(Long patientId);
}
