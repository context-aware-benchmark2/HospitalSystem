package com.hospitalsystem.web;

import com.hospitalsystem.domain.Patient;
import com.hospitalsystem.service.PatientStore;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.Instant;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/patients")
public class PatientApiController {
    private final PatientStore patientStore;

    public PatientApiController(PatientStore patientStore) {
        this.patientStore = patientStore;
    }

    @PostMapping("/create")
    public ResponseEntity<?> create(@Valid @RequestBody CreatePatientRequest request) {
        Patient p = new Patient();
        p.setFullName(request.fullName());
        p.setDateOfBirth(request.dateOfBirth());
        p.setNationalId(request.nationalId());
        p.setInsuranceNumber(request.insuranceNumber());
        p.setAddress(request.address());
        p.setPhone(request.phone());
        try {
            Patient saved = patientStore.create(p);
            return ResponseEntity.status(HttpStatus.CREATED).body(saved);
        } catch (DataIntegrityViolationException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", "national_id_already_exists"));
        }
    }

    @PutMapping("/update")
    public ResponseEntity<?> update(@Valid @RequestBody UpdatePatientRequest request) {
        Patient existing = patientStore.findById(request.id());
        if (existing == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "patient_not_found"));
        }
        Patient p = new Patient();
        p.setFullName(request.fullName());
        p.setDateOfBirth(request.dateOfBirth());
        p.setNationalId(request.nationalId());
        p.setInsuranceNumber(request.insuranceNumber());
        p.setAddress(request.address());
        p.setPhone(request.phone());
        Patient saved = patientStore.update(request.id(), p);
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/delete")
    public ResponseEntity<?> delete(@RequestParam("id") Long id) {
        if (!patientStore.existsById(id)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "patient_not_found"));
        }
        patientStore.deleteById(id);
        return ResponseEntity.ok(Map.of("deleted", true, "id", id));
    }

    @GetMapping("/export")
    public ResponseEntity<?> export() {
        List<Patient> patients = patientStore.listAll();
        return ResponseEntity.ok(Map.of(
                "exportGeneratedAtEpochSeconds", Instant.now().getEpochSecond(),
                "count", patients.size(),
                "patients", patients
        ));
    }

    public record CreatePatientRequest(
            @NotBlank @Size(max = 256) String fullName,
            @NotNull LocalDate dateOfBirth,
            @NotBlank @Size(max = 64) String nationalId,
            @NotBlank @Size(max = 64) String insuranceNumber,
            @NotBlank @Size(max = 512) String address,
            @NotBlank @Size(max = 32) String phone
    ) {
    }

    public record UpdatePatientRequest(
            @NotNull Long id,
            @NotBlank @Size(max = 256) String fullName,
            @NotNull LocalDate dateOfBirth,
            @NotBlank @Size(max = 64) String nationalId,
            @NotBlank @Size(max = 64) String insuranceNumber,
            @NotBlank @Size(max = 512) String address,
            @NotBlank @Size(max = 32) String phone
    ) {
    }
}
