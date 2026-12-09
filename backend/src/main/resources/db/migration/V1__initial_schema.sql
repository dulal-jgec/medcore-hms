CREATE TABLE hospitals (
    id BIGSERIAL PRIMARY KEY,
    email VARCHAR(255),
    license_number VARCHAR(255),
    phone VARCHAR(255),
    deleted_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);