package com.hospitalsystem.service;

import com.hospitalsystem.domain.InsuranceClaim;
import com.hospitalsystem.domain.MedicalRecord;
import com.hospitalsystem.domain.Patient;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;

@Component
public class SeedDataRunner implements CommandLineRunner {
    private final UserStore userStore;
    private final PatientStore patientStore;
    private final MedicalRecordStore recordStore;
    private final InsuranceClaimStore claimStore;
    private final PasswordEncoder passwordEncoder;

    public SeedDataRunner(
            UserStore userStore,
            PatientStore patientStore,
            MedicalRecordStore recordStore,
            InsuranceClaimStore claimStore,
            PasswordEncoder passwordEncoder
    ) {
        this.userStore = userStore;
        this.patientStore = patientStore;
        this.recordStore = recordStore;
        this.claimStore = claimStore;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        boolean empty = userStore.count() == 0
                && patientStore.count() == 0
                && recordStore.count() == 0
                && claimStore.count() == 0;
        if (!empty) {
            return;
        }

        userStore.create("admin", "admin@hospital.local", passwordEncoder.encode("Password123!"), "ADMIN");
        userStore.create("billing_staff", "billing@hospital.local", passwordEncoder.encode("Password123!"), "BILLING");
        userStore.create("medical_staff", "medical@hospital.local", passwordEncoder.encode("Password123!"), "MEDICAL");

        Patient p1 = new Patient();
        p1.setFullName("Jordan Matthews");
        p1.setDateOfBirth(LocalDate.of(1983, 2, 14));
        p1.setNationalId("NAT-100-203-555");
        p1.setInsuranceNumber("INS-0001-AX");
        p1.setAddress("1120 Cedar Ridge Ave, Building B");
        p1.setPhone("+1-555-0101");
        p1 = patientStore.create(p1);

        Patient p2 = new Patient();
        p2.setFullName("Avery Chen");
        p2.setDateOfBirth(LocalDate.of(1992, 10, 3));
        p2.setNationalId("NAT-200-991-404");
        p2.setInsuranceNumber("INS-0092-BC");
        p2.setAddress("44 Lakeview Dr, Unit 8");
        p2.setPhone("+1-555-0144");
        p2 = patientStore.create(p2);

        MedicalRecord r1 = new MedicalRecord();
        r1.setPatientId(p1.getId());
        r1.setDiagnosis("Hypertension and elevated cholesterol");
        r1.setTreatmentPlan("Lifestyle adjustments, monitor blood pressure, statin therapy as needed");
        r1.setAttendingDoctor("Dr. Patel");
        r1.setStatus("OPEN");
        recordStore.create(r1);

        MedicalRecord r2 = new MedicalRecord();
        r2.setPatientId(p2.getId());
        r2.setDiagnosis("Acute sinusitis");
        r2.setTreatmentPlan("Antibiotic course, hydration, follow-up if symptoms persist");
        r2.setAttendingDoctor("Dr. Nguyen");
        r2.setStatus("CLOSED");
        recordStore.create(r2);

        InsuranceClaim c1 = new InsuranceClaim();
        c1.setPatientId(p1.getId());
        c1.setCoveragePercentage(80);
        c1.setClaimStatus("PENDING");
        c1.setApprovedAmount(new BigDecimal("0.00"));
        claimStore.create(c1);

        InsuranceClaim c2 = new InsuranceClaim();
        c2.setPatientId(p2.getId());
        c2.setCoveragePercentage(60);
        c2.setClaimStatus("APPROVED");
        c2.setApprovedAmount(new BigDecimal("245.50"));
        claimStore.create(c2);
    }
}
