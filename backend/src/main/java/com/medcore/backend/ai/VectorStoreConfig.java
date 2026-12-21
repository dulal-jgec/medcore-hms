package com.medcore.backend.ai;

import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.pgvector.PgVectorStore;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

@Configuration
@Profile("dev")
@ConditionalOnProperty(
        prefix = "app.vectorstore",
        name = "enabled",
        havingValue = "true",
        matchIfMissing = true
)
public class VectorStoreConfig {

    @Bean
    public VectorStore vectorStore(
            EmbeddingModel embeddingModel,
            @Value("${app.vectorstore.datasource.url}") String url,
            @Value("${app.vectorstore.datasource.username}") String username,
            @Value("${app.vectorstore.datasource.password}") String password) {

        return PgVectorStore.builder(
                        createVectorJdbcTemplate(url, username, password),
                        embeddingModel)
                .dimensions(3072)
                .distanceType(PgVectorStore.PgDistanceType.COSINE_DISTANCE)
                .indexType(PgVectorStore.PgIndexType.NONE)
                .initializeSchema(true)
                .build();
    }

    @Bean("vectorDocumentJdbcTemplate")
    public VectorDocumentJdbcTemplate vectorDocumentJdbcTemplate(
            @Value("${app.vectorstore.datasource.url}") String url,
            @Value("${app.vectorstore.datasource.username}") String username,
            @Value("${app.vectorstore.datasource.password}") String password) {

        return new VectorDocumentJdbcTemplate(
                createVectorJdbcTemplate(url, username, password));
    }

    private JdbcTemplate createVectorJdbcTemplate(
            String url, String username, String password) {

        DriverManagerDataSource dataSource =
                new DriverManagerDataSource();

        dataSource.setDriverClassName("org.postgresql.Driver");
        dataSource.setUrl(url);
        dataSource.setUsername(username);
        dataSource.setPassword(password);

        return new JdbcTemplate(dataSource);
    }

    public record VectorDocumentJdbcTemplate(
            JdbcTemplate jdbcTemplate) {
    }
}