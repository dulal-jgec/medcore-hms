package com.medcore.backend.ai;

import org.springframework.ai.document.Document;
import org.springframework.context.annotation.Profile;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;

import java.util.List;

@RestController
@RequestMapping("/api/ai/pdf")
@Profile("dev")
@ConditionalOnProperty(
        prefix = "app.vectorstore",
        name = "enabled",
        havingValue = "true",
        matchIfMissing = true
)
public class PdfIngestionController {

    private final PdfIngestionService pdfIngestionService;

    public PdfIngestionController(
            PdfIngestionService pdfIngestionService) {

        this.pdfIngestionService = pdfIngestionService;
    }

    @PostMapping(
            value = "/extract",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public List<Document> extractPdf(
            @RequestParam("file") MultipartFile file) {

        return pdfIngestionService.extractDocuments(
                file.getResource());
    }

    @PostMapping(
            value = "/chunks",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public List<Document> chunkPdf(
            @RequestParam("file") MultipartFile file) {

        List<Document> documents =
                pdfIngestionService.extractDocuments(
                        file.getResource());

        return pdfIngestionService.splitDocuments(documents);
    }

    // New endpoint
    @PostMapping(
            value = "/ingest",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public List<Document> ingestPdf(
            @RequestParam("file") MultipartFile file,
            @RequestParam("hospitalId") Long hospitalId) {

        return pdfIngestionService.ingestPdf(
                file.getResource(), hospitalId);
    }
}