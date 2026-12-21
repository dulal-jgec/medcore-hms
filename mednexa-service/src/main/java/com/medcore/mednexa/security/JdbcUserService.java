package com.medcore.mednexa.security;

import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class JdbcUserService {

    private final JdbcTemplate jdbcTemplate;

    public CurrentUser loadUserByEmail(String email) {

        String sql = """
                SELECT u.id, u.hospital_id, r.name AS role
                FROM users u
                JOIN roles r ON u.role_id = r.id
                WHERE u.email = ?
                  AND u.deleted_at IS NULL
                  AND u.status = 'ACTIVE'
                """;

        return jdbcTemplate.query(
                sql,
                (rs, rowNum) -> CurrentUser.builder()
                        .userId(rs.getLong("id"))
                        .hospitalId(rs.getObject(
                                "hospital_id", Long.class))
                        .role(RoleName.valueOf(
                                rs.getString("role")))
                        .build(),
                email
        ).stream()
         .findFirst()
         .orElseThrow(() ->
                 new UsernameNotFoundException(
                         "Active user not found"));
    }
}