package com.medcore.mednexa.ai;

import com.medcore.mednexa.security.TenantContextService;
import lombok.RequiredArgsConstructor;
import org.springframework.ai.document.Document;
import org.springframework.http.MediaType;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

@RestController
@RequestMapping("/api/ai/pdf")
@ConditionalOnProperty(
        prefix = "app.vectorstore",
        name = "enabled",
        havingValue = "true",
        matchIfMissing = false
)
@PreAuthorize("hasRole('HOSPITAL_ADMIN')")
@RequiredArgsConstructor
public class PdfIngestionController {

    private final PdfIngestionService pdfIngestionService;
    private final TenantContextService tenantContextService;
    private final AiRateLimitService aiRateLimitService;

    @PostMapping(
            value = "/extract",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public List<Document> extractPdf(
            @RequestParam("file") MultipartFile file) {

        tenantContextService.getCurrentHospitalId();
        validatePdf(file);
        checkRateLimit();

        return pdfIngestionService.extractDocuments(
                file.getResource());
    }

    @PostMapping(
            value = "/chunks",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public List<Document> chunkPdf(
            @RequestParam("file") MultipartFile file) {

        tenantContextService.getCurrentHospitalId();
        validatePdf(file);
        checkRateLimit();

        List<Document> documents =
                pdfIngestionService.extractDocuments(
                        file.getResource());

        return pdfIngestionService.splitDocuments(documents);
    }

    @PostMapping(
            value = "/ingest",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public List<Document> ingestPdf(
            @RequestParam("file") MultipartFile file) {

        Long hospitalId =
                tenantContextService.getCurrentHospitalId();

        validatePdf(file);
        checkRateLimit();

        return pdfIngestionService.ingestPdf(
                file.getResource(), hospitalId);
    }

    private void checkRateLimit() {

        if (!aiRateLimitService.allowPdfUpload()) {
            throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "PDF processing limit exceeded. Try again later."
            );
        }
    }

    private void validatePdf(MultipartFile file) {

        if (file.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "PDF file cannot be empty."
            );
        }

        if (!MediaType.APPLICATION_PDF_VALUE
                .equals(file.getContentType())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only PDF files are allowed."
            );
        }

        try (InputStream input = file.getInputStream()) {

            byte[] header = input.readNBytes(5);

            String signature = new String(
                    header, StandardCharsets.US_ASCII);

            if (!"%PDF-".equals(signature)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid PDF file."
                );
            }

        } catch (IOException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Unable to read PDF file."
            );
        }
    }

    @GetMapping("/documents")
    public List<UploadedDocumentResponse> getUploadedDocuments() {

        Long hospitalId =
                tenantContextService.getCurrentHospitalId();

        return pdfIngestionService.getUploadedDocuments(hospitalId);
    }

    @DeleteMapping("/{documentId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteDocument(@PathVariable UUID documentId) {

        Long hospitalId =
                tenantContextService.getCurrentHospitalId();

        pdfIngestionService.deleteDocument(documentId, hospitalId);
    }
}