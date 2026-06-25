package com.hospitalsystem.service;

import com.hospitalsystem.domain.UserAccount;
import com.hospitalsystem.repo.UserAccountRepository;
import org.springframework.stereotype.Component;
import org.springframework.data.domain.Sort;

import java.util.List;

@Component
public class UserStore {
    private final UserAccountRepository repo;

    public UserStore(UserAccountRepository repo) {
        this.repo = repo;
    }

    public long count() {
        return repo.count();
    }

    public boolean existsByUsername(String username) {
        return repo.existsByUsername(username);
    }

    public boolean existsByEmail(String email) {
        return repo.existsByEmail(email);
    }

    public UserAccount create(String username, String email, String passwordHash, String role) {
        UserAccount u = new UserAccount();
        u.setUsername(username);
        u.setEmail(email);
        u.setPasswordHash(passwordHash);
        u.setRole(role);
        return repo.save(u);
    }

    public UserAccount findByUsername(String username) {
        return repo.findByUsername(username).orElse(null);
    }

    public List<UserAccount> listAll() {
        return repo.findAll(Sort.by(Sort.Direction.ASC, "id"));
    }
}
