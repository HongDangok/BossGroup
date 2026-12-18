package vn.bossgroup.boctach.common.numbering;

import jakarta.persistence.EntityManager;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.UUID;

/**
 * Cấp số chứng từ dạng BT-2026-00001, BG-2026-00001.
 * Dùng INSERT ... ON CONFLICT để atomic theo (tenant, doc_type, year).
 */
@Service
public class DocumentNumberService {

    private final EntityManager entityManager;

    public DocumentNumberService(EntityManager entityManager) {
        this.entityManager = entityManager;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public String next(UUID tenantId, String docType) {
        int year = LocalDate.now().getYear();
        Object value = entityManager.createNativeQuery("""
                        insert into document_counters (tenant_id, doc_type, year, next_value)
                        values (:tenantId, :docType, :year, 1)
                        on conflict (tenant_id, doc_type, year)
                        do update set next_value = document_counters.next_value + 1
                        returning next_value
                        """)
                .setParameter("tenantId", tenantId)
                .setParameter("docType", docType)
                .setParameter("year", year)
                .getSingleResult();
        long sequence = ((Number) value).longValue();
        return "%s-%d-%05d".formatted(docType, year, sequence);
    }
}
