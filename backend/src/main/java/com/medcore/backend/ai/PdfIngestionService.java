package com.medcore.backend.ai;

import org.springframework.ai.document.Document;
import org.springframework.ai.reader.pdf.PagePdfDocumentReader;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.context.annotation.Profile;
import org.springframework.ai.transformer.splitter.TokenTextSplitter;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;

import java.util.List;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Objects;
import java.util.UUID;

@Service
@Profile("dev")
@ConditionalOnProperty(
        prefix = "app.vectorstore",
        name = "enabled",
        havingValue = "true",
        matchIfMissing = true
)
public class PdfIngestionService {

    private final VectorStore vectorStore;

    public PdfIngestionService(VectorStore vectorStore) {
        this.vectorStore = vectorStore;
    }

    public List<Document> extractDocuments(Resource resource) {

        PagePdfDocumentReader reader =
                new PagePdfDocumentReader(resource);

        return reader.get().stream()
                .map(document -> new Document(
                        document.getId(),
                        document.getText()
                                .replaceAll("[\\t ]+", " ")
                                .trim(),
                        document.getMetadata()
                ))
                .toList();
    }

    public List<Document> splitDocuments(List<Document> documents) {

        TokenTextSplitter splitter = TokenTextSplitter.builder()
                .withChunkSize(200)
                .build();

        List<Document> chunks = splitter.apply(documents);
        List<Document> result = new ArrayList<>();

        for (int i = 0; i < chunks.size(); i++) {

            Document current = chunks.get(i);
            String text = current.getText();

            if (i > 0) {
                Document previous = chunks.get(i - 1);

                if (Objects.equals(
                        previous.getMetadata().get("parent_document_id"),
                        current.getMetadata().get("parent_document_id"))) {

                    String overlap = getLastWords(previous.getText(), 20);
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
                Arrays.copyOfRange(words, start, words.length));
    }

    public List<Document> enrichMetadata(
            List<Document> chunks, Long hospitalId) {

        String documentId = UUID.randomUUID().toString();

        for (Document chunk : chunks) {
            chunk.getMetadata().put("hospitalId", hospitalId);
            chunk.getMetadata().put("documentId", documentId);
        }

        return chunks;
    }

    // New method
    public List<Document> ingestPdf(
            Resource resource, Long hospitalId) {

        List<Document> documents = extractDocuments(resource);

        List<Document> chunks = splitDocuments(documents);

        List<Document> enrichedChunks =
                enrichMetadata(chunks, hospitalId);

        vectorStore.add(enrichedChunks);

        return enrichedChunks;
    }
}