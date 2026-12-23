package com.medcore.features.appointment.event;

import com.medcore.features.appointment.service.AppointmentActivityService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class AppointmentEventConsumer {

    private final AppointmentActivityService activityService;

    @KafkaListener(
            topics = "medcore.appointment-events",
            concurrency = "1"
    )
    public void consume(AppointmentEvent event) {

        log.info("Appointment event received: {}", event.eventId());

        activityService.saveActivity(event);
    }
}