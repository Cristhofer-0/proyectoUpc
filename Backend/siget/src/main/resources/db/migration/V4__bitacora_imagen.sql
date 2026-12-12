-- =====================================================================
-- V4 - Soporte de imagen adjunta (almacenada en MinIO / S3) en bitacora.
-- =====================================================================

ALTER TABLE bitacora
    ADD COLUMN imagen_object_key   VARCHAR(300),
    ADD COLUMN imagen_nombre       VARCHAR(255),
    ADD COLUMN imagen_content_type VARCHAR(100);
