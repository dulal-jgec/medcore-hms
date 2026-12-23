package com.medcore.config;

import com.medcore.features.appointment.event.AppointmentEvent;
import org.apache.kafka.common.serialization.ByteArraySerializer;
import org.apache.kafka.common.serialization.Serializer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.support.serializer.DelegatingByTypeSerializer;
import org.springframework.kafka.support.serializer.JsonSerializer;
import org.springframework.boot.autoconfigure.kafka.DefaultKafkaProducerFactoryCustomizer;
import org.springframework.kafka.core.DefaultKafkaProducerFactory;
import java.util.Map;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.listener.DefaultErrorHandler;
import org.springframework.kafka.listener.DeadLetterPublishingRecoverer;
import org.springframework.util.backoff.FixedBackOff;
import org.apache.kafka.common.TopicPartition;


@Configuration
public class KafkaConfig {

    @Bean
    public Serializer<Object> kafkaValueSerializer() {

        return new DelegatingByTypeSerializer(
                Map.of(
                        AppointmentEvent.class, new JsonSerializer<>(),
                        byte[].class, new ByteArraySerializer()
                )
        );
    }
    
    @Bean
    @SuppressWarnings("unchecked")
    public DefaultKafkaProducerFactoryCustomizer producerFactoryCustomizer(
            Serializer<Object> kafkaValueSerializer) {

        return factory -> {
            DefaultKafkaProducerFactory<Object, Object> typedFactory =
                    (DefaultKafkaProducerFactory<Object, Object>) factory;

            typedFactory.setValueSerializer(kafkaValueSerializer);
        };
    }
    
    @Bean
    public DefaultErrorHandler kafkaErrorHandler(
            KafkaTemplate<Object, Object> kafkaTemplate) {

        DeadLetterPublishingRecoverer recoverer =
                new DeadLetterPublishingRecoverer(
                        kafkaTemplate,
                        (record, exception) -> new TopicPartition(
                                record.topic() + ".DLT",
                                record.partition()
                        )
                );

        recoverer.setFailIfSendResultIsError(true);

        FixedBackOff backOff = new FixedBackOff(2000L, 2L);

        return new DefaultErrorHandler(recoverer, backOff);
    }
}