-- Hospital unique indexes

CREATE UNIQUE INDEX ux_hospital_email_active
ON hospitals(email) WHERE deleted_at IS NULL;

CREATE UNIQUE INDEX ux_hospital_license_active
ON hospitals(license_number) WHERE deleted_at IS NULL;

CREATE UNIQUE INDEX ux_hospital_phone_active
ON hospitals(phone) WHERE deleted_at IS NULL;


-- Appointment indexes

CREATE INDEX idx_appointments_hospital_date_active
ON appointments(hospital_id, appointment_date)
WHERE deleted_at IS NULL;

CREATE INDEX idx_appointments_doctor_date_active
ON appointments(doctor_id, appointment_date)
WHERE deleted_at IS NULL;

CREATE INDEX idx_appointments_hospital_doctor_active
ON appointments(hospital_id, doctor_id)
WHERE deleted_at IS NULL;

CREATE INDEX idx_appointments_hospital_patient_active
ON appointments(hospital_id, patient_id)
WHERE deleted_at IS NULL;

CREATE INDEX idx_appointments_patient_active
ON appointments(patient_id)
WHERE deleted_at IS NULL;


-- Billing and prescription indexes

CREATE INDEX idx_bills_hospital_bill_date_active
ON bills(hospital_id, bill_date)
WHERE deleted_at IS NULL;

CREATE INDEX idx_bills_hospital_status_active
ON bills(hospital_id, status)
WHERE deleted_at IS NULL;

CREATE INDEX idx_bill_items_bill_active
ON bill_items(bill_id)
WHERE deleted_at IS NULL;

CREATE INDEX idx_prescription_items_prescription_active
ON prescription_items(prescription_id)
WHERE deleted_at IS NULL;


-- Notification indexes

CREATE INDEX idx_notifications_hospital_active
ON notifications(hospital_id)
WHERE deleted_at IS NULL;

CREATE INDEX idx_notifications_recipient_active
ON notifications(recipient_id)
WHERE deleted_at IS NULL;

CREATE INDEX idx_notifications_hospital_recipient_active
ON notifications(hospital_id, recipient_id)
WHERE deleted_at IS NULL;

CREATE INDEX idx_notification_deliveries_notification_active
ON notification_deliveries(notification_id)
WHERE deleted_at IS NULL;


-- Email outbox indexes

CREATE INDEX idx_email_outbox_pending
ON email_outbox(status, next_attempt_at, created_at);

CREATE INDEX idx_email_outbox_processing
ON email_outbox(status, processing_started_at);

CREATE INDEX idx_email_outbox_user
ON email_outbox(user_id);

CREATE INDEX idx_email_outbox_user_type_attempt
ON email_outbox(user_id, type, invitation_attempt);


-- Department unique indexes

CREATE UNIQUE INDEX department_hospital_code_active_unique
ON departments(hospital_id, code)
WHERE deleted_at IS NULL;

CREATE UNIQUE INDEX department_hospital_name_active_unique
ON departments(hospital_id, name)
WHERE deleted_at IS NULL;


-- User unique indexes

CREATE UNIQUE INDEX uq_users_email_active
ON users(email)
WHERE status <> 'INVITATION_EXPIRED';

CREATE UNIQUE INDEX uq_users_phone_active
ON users(phone)
WHERE status <> 'INVITATION_EXPIRED';

ALTER TABLE users
DROP CONSTRAINT uk6dotkott2kjsp8vw4d0m25fb7;


-- Additional performance indexes

CREATE INDEX idx_accountants_hospital_active
ON accountants(hospital_id)
WHERE deleted_at IS NULL;

CREATE INDEX idx_doctors_hospital_status_active
ON doctors(hospital_id, status)
WHERE deleted_at IS NULL;

CREATE INDEX idx_hospitals_status_active
ON hospitals(status)
WHERE deleted_at IS NULL;

CREATE INDEX idx_refresh_tokens_user_id
ON refresh_tokens(user_id);

CREATE INDEX idx_users_hospital_active
ON users(hospital_id)
WHERE deleted_at IS NULL;

CREATE INDEX idx_users_role_active
ON users(role_id)
WHERE deleted_at IS NULL;


-- Prevent overlapping doctor schedules

CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE doctor_schedules
ADD CONSTRAINT doctor_schedule_no_overlap
EXCLUDE USING GIST (
    doctor_id WITH =,
    day_of_week WITH =,
    tsrange(
        DATE '2000-01-01' + start_time,
        DATE '2000-01-01' + end_time,
        '[)'
    ) WITH &&
)
WHERE (deleted_at IS NULL);