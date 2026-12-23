package com.medcore.features.appointment.repository;

import com.medcore.features.appointment.entity.AppointmentActivity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.UUID;
import java.util.List;

public interface AppointmentActivityRepository
        extends JpaRepository<AppointmentActivity, Long> {

    @Modifying
    @Query(value = """
        INSERT INTO appointment_activities
        (event_id, appointment_id, hospital_id, event_type,
         status, occurred_at, created_at, updated_at, version)
        VALUES
        (:eventId, :appointmentId, :hospitalId, :eventType,
         :status, :occurredAt, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0)
        ON CONFLICT (event_id) DO NOTHING
        """, nativeQuery = true)
    int insertIfAbsent(
            @Param("eventId") UUID eventId,
            @Param("appointmentId") Long appointmentId,
            @Param("hospitalId") Long hospitalId,
            @Param("eventType") String eventType,
            @Param("status") String status,
            @Param("occurredAt") Instant occurredAt
    );
    
    List<AppointmentActivity>
    findByAppointmentIdAndHospitalIdOrderByOccurredAtAscIdAsc(
            Long appointmentId,
            Long hospitalId
    );
}