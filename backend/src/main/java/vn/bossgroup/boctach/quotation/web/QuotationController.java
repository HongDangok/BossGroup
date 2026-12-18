package vn.bossgroup.boctach.quotation.web;

import jakarta.validation.Valid;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.bossgroup.boctach.common.web.PageResponse;
import vn.bossgroup.boctach.quotation.service.QuotationPdfService;
import vn.bossgroup.boctach.quotation.service.QuotationService;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/quotations")
public class QuotationController {

    private final QuotationService quotationService;
    private final QuotationPdfService quotationPdfService;

    public QuotationController(QuotationService quotationService,
                               QuotationPdfService quotationPdfService) {
        this.quotationService = quotationService;
        this.quotationPdfService = quotationPdfService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('quotation.create')")
    public QuotationDetail create(@Valid @RequestBody CreateQuotationRequest request) {
        return quotationService.create(request);
    }

    @GetMapping
    @PreAuthorize("hasAnyAuthority('quotation.read', 'quotation.create')")
    public PageResponse<QuotationService.QuotationSummary> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return quotationService.list(page, Math.min(Math.max(size, 1), 100));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('quotation.read', 'quotation.create')")
    public QuotationDetail get(@PathVariable UUID id) {
        return quotationService.get(id);
    }

    @GetMapping("/{id}/pdf")
    @PreAuthorize("hasAnyAuthority('quotation.read', 'quotation.create')")
    public ResponseEntity<byte[]> pdf(@PathVariable UUID id) {
        QuotationDetail quotation = quotationService.get(id);
        byte[] pdf = quotationPdfService.render(quotation);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename(quotation.code() + ".pdf").build().toString())
                .body(pdf);
    }
}
