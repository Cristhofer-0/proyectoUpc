package com.proyectoupc.siget.infrastructure.storage;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Propiedades de conexion a MinIO (S3) declaradas en {@code application.yml}.
 */
@ConfigurationProperties(prefix = "siget.almacenamiento.minio")
public record MinioProperties(
        boolean habilitado,
        String endpoint,
        String accessKey,
        String secretKey,
        String bucket,
        int expiracionUrlSeg) {
}
