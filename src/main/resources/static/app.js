(function () {
    'use strict';

    const STORAGE_KEY = 'hospital.jwt';

    function getToken() {
        try {
            return localStorage.getItem(STORAGE_KEY) || '';
        } catch (e) {
            return '';
        }
    }

    function setToken(token) {
        try {
            localStorage.setItem(STORAGE_KEY, token || '');
        } catch (e) {
        }
    }

    function clearToken() {
        try {
            localStorage.removeItem(STORAGE_KEY);
        } catch (e) {
        }
    }

    function decodeJwt(token) {
        if (!token) return null;
        const parts = String(token).split('.');
        if (parts.length < 2) return null;
        const payload = parts[1];
        try {
            const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
            const pad = base64.length % 4 === 0 ? '' : '='.repeat(4 - (base64.length % 4));
            const json = atob(base64 + pad);
            return JSON.parse(json);
        } catch (e) {
            return null;
        }
    }

    async function apiFetch(url, options) {
        const opts = options ? { ...options } : {};
        opts.headers = opts.headers ? { ...opts.headers } : {};
        const token = getToken();
        if (token) {
            opts.headers['Authorization'] = 'Bearer ' + token;
        }
        return fetch(url, opts);
    }

    function $(id) {
        return document.getElementById(id);
    }

    function formatMoney(v) {
        const n = Number(v);
        if (Number.isFinite(n)) return n.toFixed(2);
        return String(v || '0.00');
    }

    function escapeHtml(s) {
        return String(s ?? '')
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;')
            .replaceAll('"', '&quot;')
            .replaceAll("'", '&#39;');
    }

    function nowLabel() {
        const d = new Date();
        return d.toLocaleString();
    }

    function toast(kind, title, message) {
        const host = $('toastHost');
        if (!host) return;
        const id = 't_' + Math.random().toString(16).slice(2);
        const headerClass = kind === 'danger' ? 'text-bg-danger' : (kind === 'warning' ? 'text-bg-warning' : (kind === 'success' ? 'text-bg-success' : 'text-bg-primary'));

        const el = document.createElement('div');
        el.className = 'toast align-items-center border-0';
        el.id = id;
        el.setAttribute('role', 'alert');
        el.setAttribute('aria-live', 'assertive');
        el.setAttribute('aria-atomic', 'true');
        el.innerHTML =
            '<div class="toast-header ' + headerClass + '">' +
            '<strong class="me-auto">' + escapeHtml(title) + '</strong>' +
            '<small class="opacity-75">' + escapeHtml(nowLabel()) + '</small>' +
            '<button type="button" class="btn-close btn-close-white ms-2 mb-1" data-bs-dismiss="toast" aria-label="Close"></button>' +
            '</div>' +
            '<div class="toast-body bg-white">' + escapeHtml(message) + '</div>';
        host.appendChild(el);
        const t = bootstrap.Toast.getOrCreateInstance(el, { delay: 3500 });
        t.show();
        el.addEventListener('hidden.bs.toast', () => el.remove());
    }

    function setNavUser() {
        const userEl = $('navUser');
        const loginEl = $('navLogin');
        const logoutEl = $('navLogout');
        if (!userEl) return;

        const token = getToken();
        const payload = decodeJwt(token);
        if (payload && payload.sub) {
            const role = payload.role ? String(payload.role) : '';
            userEl.textContent = role ? (payload.sub + ' (' + role + ')') : payload.sub;
            if (loginEl) loginEl.classList.add('d-none');
            if (logoutEl) logoutEl.classList.remove('d-none');
        } else {
            userEl.textContent = 'Not signed in';
            if (loginEl) loginEl.classList.remove('d-none');
            if (logoutEl) logoutEl.classList.add('d-none');
        }
    }

    function wireLogout() {
        const logoutEl = $('navLogout');
        if (logoutEl) {
            logoutEl.addEventListener('click', () => {
                clearToken();
                setNavUser();
                toast('primary', 'Session', 'Logged out');
            });
        }
        const clearLocal = $('btnClearLocal');
        if (clearLocal) {
            clearLocal.addEventListener('click', () => {
                clearToken();
                setNavUser();
                toast('primary', 'Session', 'Local session cleared');
            });
        }
    }

    function statusBadgeClass(status) {
        const s = String(status || '').toUpperCase();
        if (s === 'APPROVED') return 'status-approved';
        if (s === 'PENDING') return 'status-pending';
        if (s === 'DENIED') return 'status-denied';
        if (s === 'CLOSED') return 'status-closed';
        if (s === 'OPEN') return 'status-open';
        return 'badge-soft';
    }

    const state = {
        patients: [],
        claims: [],
        medicalActivity: [],
        activity: [],
        confirmAction: null
    };

    function pushActivity(kind, title, details) {
        state.activity.unshift({
            ts: new Date().toISOString(),
            kind: kind || 'info',
            title: title || 'Activity',
            details: details || ''
        });
        state.activity = state.activity.slice(0, 12);
        renderActivity();
    }

    function renderActivity() {
        const feed = $('activityFeed');
        const count = $('activityCount');
        if (count) count.textContent = String(state.activity.length);
        if (!feed) return;
        if (!state.activity.length) {
            feed.className = 'app-activity-empty text-muted';
            feed.textContent = 'Activity will appear here as operations are performed.';
            return;
        }
        feed.className = '';
        feed.innerHTML = state.activity.map(a => {
            return (
                '<div class="app-activity-item">' +
                '<div class="app-activity-dot"></div>' +
                '<div class="flex-grow-1">' +
                '<div class="d-flex justify-content-between gap-2">' +
                '<div class="fw-semibold">' + escapeHtml(a.title) + '</div>' +
                '<div class="text-muted small">' + escapeHtml(new Date(a.ts).toLocaleString()) + '</div>' +
                '</div>' +
                '<div class="text-muted small">' + escapeHtml(a.details) + '</div>' +
                '</div>' +
                '</div>'
            );
        }).join('');
    }

    async function loadPatients() {
        const res = await apiFetch('/api/patients/export');
        const body = await res.json().catch(() => null);
        if (!res.ok || !body) {
            throw new Error('patients_export_failed');
        }
        const patients = Array.isArray(body.patients) ? body.patients : [];
        state.patients = patients;
        renderPatients();
        fillPatientSelects();
        const kpi = $('kpiPatients');
        const total = $('patientsTotal');
        if (kpi) kpi.textContent = String(patients.length);
        if (total) total.textContent = String(patients.length);
        return patients;
    }

    function renderPatients() {
        const tbody = $('patientsTbody');
        if (!tbody) return;
        const q = ($('patientSearch')?.value || '').trim().toLowerCase();
        const rows = state.patients.filter(p => {
            if (!q) return true;
            return (
                String(p.fullName || '').toLowerCase().includes(q) ||
                String(p.nationalId || '').toLowerCase().includes(q) ||
                String(p.insuranceNumber || '').toLowerCase().includes(q)
            );
        });

        if (!rows.length) {
            tbody.innerHTML = '<tr><td colspan="7" class="text-muted py-4">No patients found.</td></tr>';
            return;
        }

        tbody.innerHTML = rows.map(p => {
            const label = escapeHtml(p.fullName || '');
            const sub = escapeHtml((p.address || '').slice(0, 36));
            return (
                '<tr>' +
                '<td class="text-muted">' + escapeHtml(p.id) + '</td>' +
                '<td>' +
                '<div class="fw-semibold">' + label + '</div>' +
                '<div class="text-muted small">' + sub + '</div>' +
                '</td>' +
                '<td>' + escapeHtml(p.dateOfBirth) + '</td>' +
                '<td><span class="badge badge-soft">' + escapeHtml(p.nationalId) + '</span></td>' +
                '<td><span class="badge badge-soft">' + escapeHtml(p.insuranceNumber) + '</span></td>' +
                '<td>' + escapeHtml(p.phone) + '</td>' +
                '<td class="text-end">' +
                '<div class="btn-group btn-group-sm" role="group">' +
                '<button class="btn btn-outline-primary" type="button" data-action="editPatient" data-id="' + escapeHtml(p.id) + '"><i class="bi bi-pencil"></i></button>' +
                '<button class="btn btn-outline-danger" type="button" data-action="deletePatient" data-id="' + escapeHtml(p.id) + '"><i class="bi bi-trash"></i></button>' +
                '</div>' +
                '</td>' +
                '</tr>'
            );
        }).join('');
    }

    function fillPatientSelects() {
        const selects = [
            $('medicalPatientSelect'),
            $('medicalPatient'),
            $('claimPatient')
        ].filter(Boolean);

        const options = state.patients.map(p => {
            const label = (p.fullName || 'Patient') + ' (ID ' + p.id + ')';
            return '<option value="' + escapeHtml(p.id) + '">' + escapeHtml(label) + '</option>';
        }).join('');

        for (const s of selects) {
            const v = s.value;
            s.innerHTML = options || '<option value="">No patients available</option>';
            if (v && Array.from(s.options).some(o => o.value === v)) {
                s.value = v;
            }
        }
    }

    async function loadClaims() {
        const res = await apiFetch('/api/insurance/export-claims');
        const body = await res.json().catch(() => null);
        if (!res.ok || !body) {
            throw new Error('claims_export_failed');
        }
        const claims = Array.isArray(body.claims) ? body.claims : [];
        state.claims = claims;
        renderClaims();
        const kpi = $('kpiClaims');
        if (kpi) kpi.textContent = String(claims.length);
        return claims;
    }

    async function loadMedicalActivity() {
        const res = await apiFetch('/api/medical/export');
        const body = await res.json().catch(() => null);
        if (!res.ok || !body) {
            throw new Error('medical_export_failed');
        }
        const records = Array.isArray(body.medicalRecords) ? body.medicalRecords : [];
        state.medicalActivity = records;
        renderMedicalCards();
        return records;
    }

    function renderClaims() {
        const tbody = $('claimsTbody');
        if (!tbody) return;
        if (!state.claims.length) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-muted py-4">No claims found.</td></tr>';
            return;
        }
        tbody.innerHTML = state.claims.map(c => {
            const cls = statusBadgeClass(c.claimStatus);
            return (
                '<tr>' +
                '<td class="text-muted">' + escapeHtml(c.id) + '</td>' +
                '<td><span class="badge badge-soft">' + escapeHtml(c.patientId) + '</span></td>' +
                '<td>' + escapeHtml(c.coveragePercentage) + '%</td>' +
                '<td>$' + escapeHtml(formatMoney(c.approvedAmount)) + '</td>' +
                '<td><span class="badge ' + cls + '">' + escapeHtml(c.claimStatus) + '</span></td>' +
                '<td class="text-end">' +
                '<div class="btn-group btn-group-sm" role="group">' +
                '<button class="btn btn-outline-primary" type="button" data-action="modifyClaim" data-id="' + escapeHtml(c.id) + '"><i class="bi bi-sliders"></i><span class="ms-1 d-none d-md-inline">Modify</span></button>' +
                '</div>' +
                '</td>' +
                '</tr>'
            );
        }).join('');
    }

    function renderMedicalCards() {
        const host = $('medicalCards');
        const count = $('medicalActivityCount');
        if (count) count.textContent = String(state.medicalActivity.length);
        const kpi = $('kpiMedical');
        if (kpi) kpi.textContent = String(state.medicalActivity.length);
        if (!host) return;
        if (!state.medicalActivity.length) {
            host.innerHTML = '<div class="text-muted">No medical activity yet.</div>';
            return;
        }
        const rows = state.medicalActivity.slice(0, 12);
        host.innerHTML = rows.map(r => {
            const cls = statusBadgeClass(r.status);
            return (
                '<div class="card border-0 shadow-sm mb-3">' +
                '<div class="card-body">' +
                '<div class="d-flex justify-content-between align-items-start gap-2">' +
                '<div>' +
                '<div class="fw-semibold">Patient ID ' + escapeHtml(r.patientId) + '</div>' +
                '<div class="text-muted small">Attending: ' + escapeHtml(r.attendingDoctor || '-') + '</div>' +
                '</div>' +
                '<span class="badge ' + cls + '">' + escapeHtml(r.status) + '</span>' +
                '</div>' +
                '<hr class="my-3">' +
                '<div class="row g-3">' +
                '<div class="col-12 col-md-6">' +
                '<div class="text-muted small mb-1">Diagnosis</div>' +
                '<div>' + escapeHtml(r.diagnosis || '-') + '</div>' +
                '</div>' +
                '<div class="col-12 col-md-6">' +
                '<div class="text-muted small mb-1">Treatment plan</div>' +
                '<div>' + escapeHtml(r.treatmentPlan || '-') + '</div>' +
                '</div>' +
                '</div>' +
                '</div>' +
                '</div>'
            );
        }).join('');
    }

    function openConfirm(title, body, onYes) {
        const modalEl = $('confirmModal');
        if (!modalEl) return;
        $('confirmTitle').textContent = title || 'Confirm';
        $('confirmBody').textContent = body || 'Are you sure?';
        state.confirmAction = onYes || null;
        bootstrap.Modal.getOrCreateInstance(modalEl).show();
    }

    function wireConfirmModal() {
        const yes = $('confirmYes');
        if (!yes) return;
        yes.addEventListener('click', async () => {
            const fn = state.confirmAction;
            state.confirmAction = null;
            bootstrap.Modal.getOrCreateInstance($('confirmModal')).hide();
            if (typeof fn === 'function') {
                try {
                    await fn();
                } catch (e) {
                    toast('danger', 'Error', String(e.message || e));
                }
            }
        });
    }

    function openPatientModal(mode, patient) {
        $('patientForm')?.classList.remove('was-validated');
        $('patientModalTitle').textContent = mode === 'edit' ? 'Edit Patient' : 'Add Patient';
        $('patientSubmitBtn').textContent = mode === 'edit' ? 'Update' : 'Create';
        $('patientId').value = patient?.id ? String(patient.id) : '';
        $('patientFullName').value = patient?.fullName || '';
        $('patientDob').value = patient?.dateOfBirth || '';
        $('patientNationalId').value = patient?.nationalId || '';
        $('patientInsurance').value = patient?.insuranceNumber || '';
        $('patientAddress').value = patient?.address || '';
        $('patientPhone').value = patient?.phone || '';
        bootstrap.Modal.getOrCreateInstance($('patientModal')).show();
    }

    function openMedicalModal(mode) {
        const form = $('medicalForm');
        form?.classList.remove('was-validated');
        $('medicalMode').value = mode;

        const statusWrap = $('medicalStatusWrap');
        const diagnosis = $('medicalDiagnosis');
        const plan = $('medicalPlan');
        const doctor = $('medicalDoctor');

        if (mode === 'close') {
            $('medicalModalTitle').textContent = 'Close Case';
            $('medicalSubmitBtn').textContent = 'Close';
            if (statusWrap) statusWrap.classList.add('d-none');
            diagnosis.required = false;
            plan.required = false;
            doctor.required = false;
        } else {
            $('medicalModalTitle').textContent = 'Update Diagnosis';
            $('medicalSubmitBtn').textContent = 'Submit';
            if (statusWrap) statusWrap.classList.remove('d-none');
            diagnosis.required = true;
            plan.required = true;
            doctor.required = true;
        }

        const selected = $('medicalPatientSelect')?.value;
        if (selected && $('medicalPatient')) {
            $('medicalPatient').value = selected;
        }

        bootstrap.Modal.getOrCreateInstance($('medicalModal')).show();
    }

    function openClaimModal(mode, claim) {
        const form = $('claimForm');
        form?.classList.remove('was-validated');
        $('claimMode').value = mode;

        const statusWrap = $('claimStatusWrap');
        const patientWrap = $('claimPatientWrap');
        const patientSel = $('claimPatient');

        if (mode === 'modify') {
            $('claimModalTitle').textContent = 'Modify Coverage';
            $('claimSubmitBtn').textContent = 'Save';
            $('claimId').value = claim?.id ? String(claim.id) : '';
            if (patientWrap) patientWrap.classList.add('d-none');
            if (patientSel) patientSel.required = false;
            if (statusWrap) statusWrap.classList.remove('d-none');
            $('claimCoverage').value = claim?.coveragePercentage ?? 80;
            $('claimAmount').value = formatMoney(claim?.approvedAmount ?? 0);
            $('claimStatus').value = String(claim?.claimStatus || 'APPROVED');
        } else {
            $('claimModalTitle').textContent = 'Approve Claim';
            $('claimSubmitBtn').textContent = 'Approve';
            $('claimId').value = '';
            if (patientWrap) patientWrap.classList.remove('d-none');
            if (patientSel) patientSel.required = true;
            if (statusWrap) statusWrap.classList.add('d-none');
            const selected = $('medicalPatientSelect')?.value;
            if (selected && $('claimPatient')) $('claimPatient').value = selected;
        }
        bootstrap.Modal.getOrCreateInstance($('claimModal')).show();
    }

    function wireForms() {
        const patientForm = $('patientForm');
        if (patientForm) {
            patientForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                if (!patientForm.checkValidity()) {
                    patientForm.classList.add('was-validated');
                    return;
                }
                const id = $('patientId').value.trim();
                const payload = {
                    fullName: $('patientFullName').value.trim(),
                    dateOfBirth: $('patientDob').value,
                    nationalId: $('patientNationalId').value.trim(),
                    insuranceNumber: $('patientInsurance').value.trim(),
                    address: $('patientAddress').value.trim(),
                    phone: $('patientPhone').value.trim()
                };

                const res = await apiFetch(id ? '/api/patients/update' : '/api/patients/create', {
                    method: id ? 'PUT' : 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(id ? { id: Number(id), ...payload } : payload)
                });
                const body = await res.json().catch(() => null);
                if (!res.ok) {
                    toast('danger', 'Patients', (body && body.error) ? body.error : 'operation_failed');
                    return;
                }
                bootstrap.Modal.getOrCreateInstance($('patientModal')).hide();
                toast('success', 'Patients', id ? 'Patient updated' : 'Patient created');
                pushActivity('info', id ? 'Patient updated' : 'Patient created', payload.fullName);
                await loadPatients();
            });
        }

        const medicalForm = $('medicalForm');
        if (medicalForm) {
            medicalForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                if (!medicalForm.checkValidity()) {
                    medicalForm.classList.add('was-validated');
                    return;
                }
                const mode = $('medicalMode').value;
                const patientId = Number($('medicalPatient').value);
                const doctor = $('medicalDoctor').value.trim();
                const diagnosis = $('medicalDiagnosis').value.trim();
                const plan = $('medicalPlan').value.trim();

                if (mode === 'close') {
                    const res = await apiFetch('/api/medical/close-case', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            patientId,
                            diagnosis: diagnosis || undefined,
                            treatmentPlan: plan || undefined,
                            attendingDoctor: doctor || undefined
                        })
                    });
                    const body = await res.json().catch(() => null);
                    if (!res.ok || !body) {
                        toast('danger', 'Medical', (body && body.error) ? body.error : 'operation_failed');
                        return;
                    }
                    bootstrap.Modal.getOrCreateInstance($('medicalModal')).hide();
                    toast('success', 'Medical', 'Case closed');
                    pushActivity('info', 'Case closed', 'Patient ID ' + patientId);
                    state.medicalActivity.unshift(body);
                    state.medicalActivity = state.medicalActivity.slice(0, 200);
                    renderMedicalCards();
                } else {
                    const res = await apiFetch('/api/medical/update-diagnosis', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            patientId,
                            diagnosis,
                            treatmentPlan: plan,
                            attendingDoctor: doctor,
                            status: $('medicalStatus').value
                        })
                    });
                    const body = await res.json().catch(() => null);
                    if (!res.ok || !body) {
                        toast('danger', 'Medical', (body && body.error) ? body.error : 'operation_failed');
                        return;
                    }
                    bootstrap.Modal.getOrCreateInstance($('medicalModal')).hide();
                    toast('success', 'Medical', 'Diagnosis updated');
                    pushActivity('info', 'Diagnosis updated', 'Patient ID ' + patientId);
                    state.medicalActivity.unshift(body);
                    state.medicalActivity = state.medicalActivity.slice(0, 200);
                    renderMedicalCards();
                }
            });
        }

        const claimForm = $('claimForm');
        if (claimForm) {
            claimForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                if (!claimForm.checkValidity()) {
                    claimForm.classList.add('was-validated');
                    return;
                }
                const mode = $('claimMode').value;
                const coveragePercentage = Number($('claimCoverage').value);
                const approvedAmount = Number($('claimAmount').value);

                if (mode === 'modify') {
                    const claimId = Number($('claimId').value);
                    const res = await apiFetch('/api/insurance/modify-coverage', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            claimId,
                            coveragePercentage,
                            approvedAmount,
                            claimStatus: $('claimStatus').value
                        })
                    });
                    const body = await res.json().catch(() => null);
                    if (!res.ok || !body) {
                        toast('danger', 'Insurance', (body && body.error) ? body.error : 'operation_failed');
                        return;
                    }
                    bootstrap.Modal.getOrCreateInstance($('claimModal')).hide();
                    toast('success', 'Insurance', 'Claim updated');
                    pushActivity('info', 'Claim updated', 'Claim ID ' + claimId);
                    await loadClaims();
                } else {
                    const patientId = Number($('claimPatient').value);
                    const res = await apiFetch('/api/insurance/approve-claim', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ patientId, coveragePercentage, approvedAmount })
                    });
                    const body = await res.json().catch(() => null);
                    if (!res.ok || !body) {
                        toast('danger', 'Insurance', (body && body.error) ? body.error : 'operation_failed');
                        return;
                    }
                    bootstrap.Modal.getOrCreateInstance($('claimModal')).hide();
                    toast('success', 'Insurance', 'Claim approved');
                    pushActivity('info', 'Claim approved', 'Patient ID ' + patientId);
                    await loadClaims();
                }
            });
        }
    }

    function wireButtons() {
        document.body.addEventListener('click', (e) => {
            const btn = e.target.closest('button');
            if (!btn) return;
            const open = btn.getAttribute('data-open');
            if (open === 'patientCreate') {
                openPatientModal('create', null);
            } else if (open === 'medicalUpdate') {
                openMedicalModal('update');
            } else if (open === 'medicalClose') {
                openMedicalModal('close');
            } else if (open === 'claimApprove') {
                openClaimModal('approve', null);
            }
        });

        const refreshAll = $('btnRefreshAll');
        if (refreshAll) {
            refreshAll.addEventListener('click', async () => {
                try {
                    await loadPatients();
                    await loadClaims();
                    await loadMedicalActivity();
                    toast('success', 'Refresh', 'Data refreshed');
                } catch (e) {
                    toast('danger', 'Refresh', String(e.message || e));
                }
            });
        }

        const btnPatientsRefresh = $('btnPatientsRefresh');
        if (btnPatientsRefresh) btnPatientsRefresh.addEventListener('click', () => loadPatients().catch(err => toast('danger', 'Patients', String(err.message || err))));
        const btnClaimsRefresh = $('btnClaimsRefresh');
        if (btnClaimsRefresh) btnClaimsRefresh.addEventListener('click', () => loadClaims().catch(err => toast('danger', 'Insurance', String(err.message || err))));

        const patientSearch = $('patientSearch');
        if (patientSearch) patientSearch.addEventListener('input', () => renderPatients());

        const btnPatientsExport = $('btnPatientsExport');
        if (btnPatientsExport) btnPatientsExport.addEventListener('click', () => doExportPatients(true));
        const btnClaimsExport = $('btnClaimsExport');
        if (btnClaimsExport) btnClaimsExport.addEventListener('click', () => doExportClaims(true));

        const btnExportPatients2 = $('btnExportPatients2');
        if (btnExportPatients2) btnExportPatients2.addEventListener('click', () => doExportPatients(false));
        const btnExportClaims2 = $('btnExportClaims2');
        if (btnExportClaims2) btnExportClaims2.addEventListener('click', () => doExportClaims(false));
        const btnExportAll = $('btnExportAll');
        if (btnExportAll) btnExportAll.addEventListener('click', () => doExportAll(true));
        const btnExportAll2 = $('btnExportAll2');
        if (btnExportAll2) btnExportAll2.addEventListener('click', () => doExportAll(false));

        const patientsTbody = $('patientsTbody');
        if (patientsTbody) {
            patientsTbody.addEventListener('click', (e) => {
                const action = e.target.closest('button')?.getAttribute('data-action');
                const idStr = e.target.closest('button')?.getAttribute('data-id');
                if (!action || !idStr) return;
                const id = Number(idStr);
                const patient = state.patients.find(p => Number(p.id) === id) || null;
                if (action === 'editPatient' && patient) {
                    openPatientModal('edit', patient);
                }
                if (action === 'deletePatient' && patient) {
                    openConfirm('Delete patient', 'Delete ' + (patient.fullName || 'patient') + ' (ID ' + id + ')?', async () => {
                        const res = await apiFetch('/api/patients/delete?id=' + encodeURIComponent(String(id)), { method: 'DELETE' });
                        const body = await res.json().catch(() => null);
                        if (!res.ok) {
                            toast('danger', 'Patients', (body && body.error) ? body.error : 'delete_failed');
                            return;
                        }
                        toast('success', 'Patients', 'Patient deleted');
                        pushActivity('info', 'Patient deleted', 'Patient ID ' + id);
                        await loadPatients();
                    });
                }
            });
        }

        const claimsTbody = $('claimsTbody');
        if (claimsTbody) {
            claimsTbody.addEventListener('click', (e) => {
                const action = e.target.closest('button')?.getAttribute('data-action');
                const idStr = e.target.closest('button')?.getAttribute('data-id');
                if (!action || !idStr) return;
                const id = Number(idStr);
                const claim = state.claims.find(c => Number(c.id) === id) || null;
                if (action === 'modifyClaim' && claim) {
                    openClaimModal('modify', claim);
                }
            });
        }

        const medicalSelect = $('medicalPatientSelect');
        if (medicalSelect) {
            medicalSelect.addEventListener('change', () => {
                if ($('medicalPatient')) $('medicalPatient').value = medicalSelect.value;
                if ($('claimPatient')) $('claimPatient').value = medicalSelect.value;
            });
        }
    }

    async function doExportPatients(download) {
        const res = await apiFetch('/api/patients/export');
        const body = await res.json().catch(() => null);
        if (!res.ok || !body) {
            toast('danger', 'Export', 'patients_export_failed');
            return null;
        }
        const pretty = JSON.stringify(body, null, 2);
        const pre = $('exportPatientsPre');
        if (pre) pre.textContent = pretty;
        if (download) downloadJson('patients-export.json', pretty);
        toast('success', 'Export', 'Patients export generated');
        pushActivity('info', 'Patients exported', 'Count ' + (Array.isArray(body.patients) ? body.patients.length : 0));
        return body;
    }

    async function doExportClaims(download) {
        const res = await apiFetch('/api/insurance/export-claims');
        const body = await res.json().catch(() => null);
        if (!res.ok || !body) {
            toast('danger', 'Export', 'claims_export_failed');
            return null;
        }
        const pretty = JSON.stringify(body, null, 2);
        const pre = $('exportClaimsPre');
        if (pre) pre.textContent = pretty;
        if (download) downloadJson('claims-export.json', pretty);
        toast('success', 'Export', 'Claims export generated');
        pushActivity('info', 'Claims exported', 'Count ' + (Array.isArray(body.claims) ? body.claims.length : 0));
        return body;
    }

    async function doExportAll(download) {
        const p = await doExportPatients(false);
        const c = await doExportClaims(false);
        if (download) {
            const bundle = JSON.stringify({ patientsExport: p, claimsExport: c }, null, 2);
            downloadJson('hospital-export.json', bundle);
        }
    }

    function downloadJson(filename, content) {
        const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    }

    function setRoute(route) {
        const views = ['overview', 'patients', 'medical', 'insurance', 'exports'];
        const r = views.includes(route) ? route : 'overview';

        for (const v of views) {
            const el = $('view-' + v);
            if (el) el.classList.toggle('d-none', v !== r);
        }

        document.querySelectorAll('.app-nav-link[data-route]').forEach(a => {
            a.classList.toggle('active', a.getAttribute('data-route') === r);
        });
    }

    function initRouting() {
        function update() {
            const hash = window.location.hash || '#overview';
            const route = hash.replace('#', '').trim() || 'overview';
            setRoute(route);
            if (route === 'patients') {
                if (!state.patients.length) loadPatients().catch(err => toast('danger', 'Patients', String(err.message || err)));
            }
            if (route === 'insurance') {
                if (!state.claims.length) loadClaims().catch(err => toast('danger', 'Insurance', String(err.message || err)));
            }
            if (route === 'medical') {
                if (!state.patients.length) loadPatients().catch(err => toast('danger', 'Medical', String(err.message || err)));
                if (!state.medicalActivity.length) loadMedicalActivity().catch(() => {});
            }
            if (route === 'exports') {
                if (!state.patients.length) loadPatients().catch(() => {});
                if (!state.claims.length) loadClaims().catch(() => {});
            }
        }
        window.addEventListener('hashchange', update);
        update();
    }

    function initDashboard() {
        setNavUser();
        wireLogout();
        wireConfirmModal();
        wireForms();
        wireButtons();
        initRouting();

        const token = getToken();
        const payload = decodeJwt(token);
        const session = $('kpiSession');
        if (session) session.textContent = payload && payload.sub ? 'Signed in' : 'Guest';

        loadPatients().catch(() => {});
        loadClaims().catch(() => {});
        loadMedicalActivity().catch(() => {});
        renderMedicalCards();
        renderActivity();
    }

    function initAdmin() {
        setNavUser();
        wireLogout();
    }

    window.HospitalApp = {
        getToken,
        setToken,
        clearToken,
        decodeJwt,
        apiFetch,
        initDashboard,
        initAdmin
    };
})();
