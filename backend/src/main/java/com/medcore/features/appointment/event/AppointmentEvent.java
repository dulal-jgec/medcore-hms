package com.medcore.features.appointment.event;

import java.time.Instant;
import java.util.UUID;

public record AppointmentEvent(
        UUID eventId,
        Long appointmentId,
        Long hospitalId,
        String eventType,
        String status,
        Instant occurredAt
) {
}