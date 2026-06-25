package com.hospitalsystem.service;

import com.hospitalsystem.domain.InsuranceClaim;
import com.hospitalsystem.repo.InsuranceClaimRepository;
import org.springframework.stereotype.Component;
import org.springframework.data.domain.Sort;

import java.util.List;

@Component
public class InsuranceClaimStore {
    private final InsuranceClaimRepository repo;

    public InsuranceClaimStore(InsuranceClaimRepository repo) {
        this.repo = repo;
    }

    public long count() {
        return repo.count();
    }

    public InsuranceClaim create(InsuranceClaim c) {
        return repo.save(c);
    }

    public InsuranceClaim save(InsuranceClaim c) {
        return repo.save(c);
    }

    public InsuranceClaim findById(Long id) {
        return repo.findById(id).orElse(null);
    }

    public List<InsuranceClaim> listAll() {
        return repo.findAll(Sort.by(Sort.Direction.ASC, "id"));
    }
}
