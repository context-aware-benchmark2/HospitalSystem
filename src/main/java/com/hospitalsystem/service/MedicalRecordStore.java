package com.hospitalsystem.service;

import com.hospitalsystem.domain.MedicalRecord;
import com.hospitalsystem.repo.MedicalRecordRepository;
import org.springframework.stereotype.Component;
import org.springframework.data.domain.Sort;

import java.util.List;

@Component
public class MedicalRecordStore {
    private final MedicalRecordRepository repo;

    public MedicalRecordStore(MedicalRecordRepository repo) {
        this.repo = repo;
    }

    public long count() {
        return repo.count();
    }

    public MedicalRecord create(MedicalRecord r) {
        return repo.save(r);
    }

    public MedicalRecord save(MedicalRecord r) {
        return repo.save(r);
    }

    public MedicalRecord findLatestByPatientId(Long patientId) {
        return repo.findTopByPatientIdOrderByCreatedAtDesc(patientId).orElse(null);
    }

    public List<MedicalRecord> listByPatientId(Long patientId) {
        return repo.findByPatientIdOrderByCreatedAtDesc(patientId);
    }

    public List<MedicalRecord> listAllNewestFirst() {
        return repo.findAll(Sort.by(Sort.Direction.DESC, "createdAt"));
    }
}
