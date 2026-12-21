package com.medcore.mednexa.security;

import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class TenantContextService {

    private final CurrentUserService currentUserService;
    private final JdbcTemplate jdbcTemplate;

    public Long getCurrentHospitalId() {

        Long hospitalId = currentUserService
                .getCurrentUser()
                .getHospitalId();

        if (hospitalId == null) {
            throw new AccessDeniedException(
                    "User is not associated with a hospital"
            );
        }

        String sql = """
                SELECT EXISTS (
                    SELECT 1
                    FROM hospitals
                    WHERE id = ?
                      AND deleted_at IS NULL
                      AND status = 'ACTIVE'
                )
                """;

        Boolean active = jdbcTemplate.queryForObject(
                sql, Boolean.class, hospitalId
        );

        if (!Boolean.TRUE.equals(active)) {
            throw new AccessDeniedException(
                    "Hospital is unavailable"
            );
        }

        return hospitalId;
    }
}