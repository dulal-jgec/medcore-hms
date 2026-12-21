package com.medcore.mednexa.ai;

import org.springframework.ai.document.Document;
import org.springframework.ai.reader.pdf.PagePdfDocumentReader;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.ai.transformer.splitter.TokenTextSplitter;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.List;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Objects;
import java.util.UUID;

@Service
@ConditionalOnProperty(
        prefix = "app.vectorstore",
        name = "enabled",
        havingValue = "true",
        matchIfMissing = false
)
public class PdfIngestionService {

    private final VectorStore vectorStore;
    private final JdbcTemplate vectorJdbcTemplate;

    public PdfIngestionService(
            VectorStore vectorStore,
            VectorStoreConfig.VectorDocumentJdbcTemplate database) {

        this.vectorStore = vectorStore;
        this.vectorJdbcTemplate = database.jdbcTemplate();
    }

    public List<Document> extractDocuments(Resource resource) {

        PagePdfDocumentReader reader =
                new PagePdfDocumentReader(resource);

        List<Document> documents = reader.get();

        if (documents.size() > 20) {
            throw new ResponseStatusException(
                    HttpStatus.PAYLOAD_TOO_LARGE,
                    "PDF must not exceed 20 pages."
            );
        }

        return documents.stream()
                .map(document -> new Document(
                        document.getId(),
                        document.getText()
                                .replaceAll("[\\t ]+", " ")
                                .trim(),
                        document.getMetadata()
                ))
                .filter(document ->
                        !document.getText().isBlank())
                .toList();
    }

    public List<Document> splitDocuments(
            List<Document> documents) {

        TokenTextSplitter splitter =
                TokenTextSplitter.builder()
                        .withChunkSize(100)
                        .build();

        List<Document> chunks = splitter.apply(documents);
        List<Document> result = new ArrayList<>();

        for (int i = 0; i < chunks.size(); i++) {

            Document current = chunks.get(i);
            String text = current.getText();

            if (i > 0) {

                Document previous = chunks.get(i - 1);

                Object parentId = current.getMetadata()
                        .get("parent_document_id");

                if (parentId != null && Objects.equals(
                        previous.getMetadata()
                                .get("parent_document_id"),
                        parentId)) {

                    String overlap =
                            getLastWords(previous.getText(), 10);

                    text = overlap + " " + text;
                }
            }

            result.add(new Document(
                    current.getId(),
                    text,
                    current.getMetadata()
            ));
        }

        return result;
    }

    private String getLastWords(String text, int count) {

        String[] words = text.split("\\s+");

        int start = Math.max(0, words.length - count);

        return String.join(" ",
                Arrays.copyOfRange(
                        words, start, words.length));
    }

    public List<Document> enrichMetadata(
            List<Document> chunks, Long hospitalId) {

        String documentId = UUID.randomUUID().toString();

        for (Document chunk : chunks) {

            chunk.getMetadata().put(
                    "hospitalId", hospitalId);

            chunk.getMetadata().put(
                    "documentId", documentId);
        }

        return chunks;
    }

    public List<Document> ingestPdf(
            Resource resource, Long hospitalId) {

        List<Document> documents =
                extractDocuments(resource);

        List<Document> chunks =
                splitDocuments(documents);

        if (chunks.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "PDF contains no extractable text."
            );
        }

        if (chunks.size() > 1000) {
            throw new ResponseStatusException(
                    HttpStatus.PAYLOAD_TOO_LARGE,
                    "PDF must not exceed 1000 text chunks."
            );
        }

        List<Document> enrichedChunks =
                enrichMetadata(chunks, hospitalId);

        vectorStore.add(enrichedChunks);

        return enrichedChunks;
    }

    public List<UploadedDocumentResponse> getUploadedDocuments(
            Long hospitalId) {

        String sql = """
                SELECT
                    metadata ->> 'documentId' AS document_id,
                    metadata ->> 'file_name' AS file_name,
                    COUNT(*) AS total_chunks
                FROM public.vector_store
                WHERE metadata ->> 'hospitalId' = ?
                  AND metadata ->> 'documentId' IS NOT NULL
                  AND metadata ->> 'file_name' <> ''
                GROUP BY
                    metadata ->> 'documentId',
                    metadata ->> 'file_name'
                ORDER BY file_name, document_id
                """;

        return vectorJdbcTemplate.query(
                sql,
                (rs, rowNum) -> new UploadedDocumentResponse(
                        rs.getString("document_id"),
                        rs.getString("file_name"),
                        rs.getLong("total_chunks")
                ),
                hospitalId.toString()
        );
    }

    public void deleteDocument(
            UUID documentId, Long hospitalId) {

        String sql = """
                DELETE FROM public.vector_store
                WHERE metadata ->> 'documentId' = ?
                  AND metadata ->> 'hospitalId' = ?
                  AND metadata ->> 'file_name' <> ''
                """;

        int deletedChunks = vectorJdbcTemplate.update(
                sql,
                documentId.toString(),
                hospitalId.toString()
        );

        if (deletedChunks == 0) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Document not found."
            );
        }
    }
}