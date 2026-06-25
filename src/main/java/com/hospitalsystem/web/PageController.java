package com.hospitalsystem.web;

import com.hospitalsystem.auth.JwtService;
import com.hospitalsystem.service.InsuranceClaimStore;
import com.hospitalsystem.service.MedicalRecordStore;
import com.hospitalsystem.service.PatientStore;
import com.hospitalsystem.service.UserStore;
import io.jsonwebtoken.Claims;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

import jakarta.servlet.http.HttpServletRequest;
import java.util.Map;

@Controller
public class PageController {
    private final JwtService jwtService;
    private final UserStore userStore;
    private final PatientStore patientStore;
    private final MedicalRecordStore recordStore;
    private final InsuranceClaimStore claimStore;

    public PageController(
            JwtService jwtService,
            UserStore userStore,
            PatientStore patientStore,
            MedicalRecordStore recordStore,
            InsuranceClaimStore claimStore
    ) {
        this.jwtService = jwtService;
        this.userStore = userStore;
        this.patientStore = patientStore;
        this.recordStore = recordStore;
        this.claimStore = claimStore;
    }

    @GetMapping("/")
    public String root() {
        return "redirect:/login";
    }

    @GetMapping("/login")
    public String login() {
        return "login";
    }

    @GetMapping("/dashboard")
    public String dashboard(HttpServletRequest request, Model model) {
        JwtView jwtView = resolveJwtView(request);
        model.addAttribute("jwt", jwtView);
        model.addAttribute("counts", Map.of(
                "users", userStore.count(),
                "patients", patientStore.count(),
                "medicalRecords", recordStore.count(),
                "insuranceClaims", claimStore.count()
        ));
        return "dashboard";
    }

    @GetMapping("/admin-overview")
    public String adminOverview(HttpServletRequest request, Model model) {
        JwtView jwtView = resolveJwtView(request);
        model.addAttribute("jwt", jwtView);
        model.addAttribute("counts", Map.of(
                "users", userStore.count(),
                "patients", patientStore.count(),
                "medicalRecords", recordStore.count(),
                "insuranceClaims", claimStore.count()
        ));
        return "admin-overview";
    }

    private JwtView resolveJwtView(HttpServletRequest request) {
        String auth = request.getHeader("Authorization");
        if (auth == null || auth.isBlank()) {
            return new JwtView(false, "missing", null, null, null, null);
        }
        String token = auth;
        if (auth.toLowerCase().startsWith("bearer ")) {
            token = auth.substring("bearer ".length()).trim();
        }
        if (token.isBlank()) {
            return new JwtView(false, "missing", null, null, null, null);
        }
        try {
            Claims claims = jwtService.parseAndValidate(token);
            return new JwtView(true, "valid", claims.getSubject(), String.valueOf(claims.get("uid")), String.valueOf(claims.get("role")), String.valueOf(claims.get("email")));
        } catch (Exception e) {
            return new JwtView(false, "invalid", null, null, null, null);
        }
    }

    public record JwtView(boolean present, String status, String subject, String uid, String role, String email) {
    }
}
