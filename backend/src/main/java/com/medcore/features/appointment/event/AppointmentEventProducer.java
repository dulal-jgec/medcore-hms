package com.medcore.features.appointment.event;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class AppointmentEventProducer {

    private final KafkaTemplate<String, AppointmentEvent> kafkaTemplate;

    private static final String TOPIC = "medcore.appointment-events";

    public void publish(AppointmentEvent event) {

        try {
            kafkaTemplate.send(
                    TOPIC,
                    event.appointmentId().toString(),
                    event
            ).whenComplete((result, ex) -> {

                if (ex != null) {
                    log.error("Failed to publish event: {}", event.eventId(), ex);
                } else {
                    log.info("Event published: {}, partition: {}, offset: {}",
                            event.eventId(),
                            result.getRecordMetadata().partition(),
                            result.getRecordMetadata().offset());
                }
            });

        } catch (Exception ex) {
            log.error("Kafka send failed: {}", event.eventId(), ex);
        }
    }
}