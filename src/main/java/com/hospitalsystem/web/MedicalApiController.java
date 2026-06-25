package com.hospitalsystem.web;

import com.hospitalsystem.domain.MedicalRecord;
import com.hospitalsystem.service.MedicalRecordStore;
import com.hospitalsystem.service.PatientStore;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/medical")
public class MedicalApiController {
    private final MedicalRecordStore recordStore;
    private final PatientStore patientStore;

    public MedicalApiController(MedicalRecordStore recordStore, PatientStore patientStore) {
        this.recordStore = recordStore;
        this.patientStore = patientStore;
    }

    @PostMapping("/update-diagnosis")
    public ResponseEntity<?> updateDiagnosis(@Valid @RequestBody UpdateDiagnosisRequest request) {
        if (!patientStore.existsById(request.patientId())) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "patient_not_found"));
        }

        MedicalRecord record = new MedicalRecord();
        record.setPatientId(request.patientId());
        record.setDiagnosis(request.diagnosis());
        record.setTreatmentPlan(request.treatmentPlan());
        record.setAttendingDoctor(request.attendingDoctor());
        record.setStatus(Optional.ofNullable(request.status()).filter(s -> !s.isBlank()).orElse("OPEN"));
        MedicalRecord saved = recordStore.create(record);
        return ResponseEntity.ok(saved);
    }

    @PostMapping("/close-case")
    public ResponseEntity<?> closeCase(@Valid @RequestBody CloseCaseRequest request) {
        if (!patientStore.existsById(request.patientId())) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "patient_not_found"));
        }

        MedicalRecord latest = recordStore.findLatestByPatientId(request.patientId());
        if (latest == null) {
            MedicalRecord record = new MedicalRecord();
            record.setPatientId(request.patientId());
            record.setDiagnosis(Optional.ofNullable(request.diagnosis()).filter(s -> !s.isBlank()).orElse("CASE_CLOSED_WITHOUT_PRIOR_RECORD"));
            record.setTreatmentPlan(Optional.ofNullable(request.treatmentPlan()).filter(s -> !s.isBlank()).orElse("N/A"));
            record.setAttendingDoctor(Optional.ofNullable(request.attendingDoctor()).filter(s -> !s.isBlank()).orElse("UNKNOWN"));
            record.setStatus("CLOSED");
            MedicalRecord saved = recordStore.create(record);
            return ResponseEntity.ok(saved);
        }

        latest.setStatus("CLOSED");
        if (request.attendingDoctor() != null && !request.attendingDoctor().isBlank()) {
            latest.setAttendingDoctor(request.attendingDoctor());
        }
        MedicalRecord saved = recordStore.save(latest);
        return ResponseEntity.ok(saved);
    }

    @GetMapping("/export")
    public ResponseEntity<?> export() {
        List<MedicalRecord> records = recordStore.listAllNewestFirst();
        return ResponseEntity.ok(Map.of(
                "exportGeneratedAtEpochSeconds", Instant.now().getEpochSecond(),
                "count", records.size(),
                "medicalRecords", records
        ));
    }

    public record UpdateDiagnosisRequest(
            @NotNull Long patientId,
            @NotBlank @Size(max = 2000) String diagnosis,
            @NotBlank @Size(max = 4000) String treatmentPlan,
            @NotBlank @Size(max = 256) String attendingDoctor,
            String status
    ) {
    }

    public record CloseCaseRequest(
            @NotNull Long patientId,
            String diagnosis,
            String treatmentPlan,
            String attendingDoctor
    ) {
    }
}
