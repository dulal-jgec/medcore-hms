package com.medcore.features.appointment.dto.response;

import lombok.Builder;
import lombok.Getter;

import java.time.Instant;

@Getter
@Builder
public class AppointmentActivityResponse {

    private Long id;
    private String eventType;
    private String status;
    private Instant occurredAt;
}