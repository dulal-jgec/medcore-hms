package com.medcore.features.appointment.service;

import com.medcore.features.appointment.event.AppointmentEvent;
import com.medcore.features.appointment.repository.AppointmentActivityRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Slf4j
public class AppointmentActivityService {

    private final AppointmentActivityRepository repository;

    @Transactional
    public void saveActivity(AppointmentEvent event) {
    	
        int inserted = repository.insertIfAbsent(
                event.eventId(),
                event.appointmentId(),
                event.hospitalId(),
                event.eventType(),
                event.status(),
                event.occurredAt()
        );

        if (inserted == 0) {
            log.info("Duplicate event skipped: {}", event.eventId());
        } else {
            log.info("Appointment activity inserted: {}", event.eventId());
        }
    }
}