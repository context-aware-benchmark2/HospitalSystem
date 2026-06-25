package com.hospitalsystem.repo;

import com.hospitalsystem.domain.MedicalRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MedicalRecordRepository extends JpaRepository<MedicalRecord, Long> {
    List<MedicalRecord> findByPatientIdOrderByCreatedAtDesc(Long patientId);
    Optional<MedicalRecord> findTopByPatientIdOrderByCreatedAtDesc(Long patientId);
}
