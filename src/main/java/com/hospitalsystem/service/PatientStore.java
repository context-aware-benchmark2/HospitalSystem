package com.hospitalsystem.service;

import com.hospitalsystem.domain.Patient;
import com.hospitalsystem.repo.PatientRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class PatientStore {
    private final PatientRepository repo;

    public PatientStore(PatientRepository repo) {
        this.repo = repo;
    }

    public long count() {
        return repo.count();
    }

    public Patient create(Patient p) {
        return repo.save(p);
    }

    public Patient findById(Long id) {
        return repo.findById(id).orElse(null);
    }

    public boolean existsById(Long id) {
        return repo.existsById(id);
    }

    public Patient update(Long id, Patient p) {
        Patient existing = repo.findById(id).orElse(null);
        if (existing == null) {
            return null;
        }
        existing.setFullName(p.getFullName());
        existing.setDateOfBirth(p.getDateOfBirth());
        existing.setNationalId(p.getNationalId());
        existing.setInsuranceNumber(p.getInsuranceNumber());
        existing.setAddress(p.getAddress());
        existing.setPhone(p.getPhone());
        return repo.save(existing);
    }

    public boolean deleteById(Long id) {
        if (id == null) return false;
        if (!repo.existsById(id)) return false;
        repo.deleteById(id);
        return true;
    }

    public List<Patient> listAll() {
        return repo.findAll(Sort.by(Sort.Direction.ASC, "id"));
    }
}
