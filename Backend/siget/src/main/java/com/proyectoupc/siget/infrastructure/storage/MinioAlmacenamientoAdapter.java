package com.proyectoupc.siget.infrastructure.storage;

import java.io.ByteArrayInputStream;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import com.proyectoupc.siget.application.port.out.AlmacenamientoArchivosPort;

import io.minio.BucketExistsArgs;
import io.minio.GetPresignedObjectUrlArgs;
import io.minio.MakeBucketArgs;
import io.minio.MinioClient;
import io.minio.PutObjectArgs;
import io.minio.http.Method;

/**
 * Adaptador S3 sobre MinIO para almacenar y servir evidencias de bitacora.
 */
@Component
public class MinioAlmacenamientoAdapter implements AlmacenamientoArchivosPort {

    private static final Logger log = LoggerFactory.getLogger(MinioAlmacenamientoAdapter.class);

    private static final Map<String, String> EXTENSIONES = Map.of(
            "image/png", ".png",
            "image/jpeg", ".jpg",
            "image/webp", ".webp",
            "image/gif", ".gif"
    );

    private final MinioClient minioClient;
    private final MinioProperties props;

    public MinioAlmacenamientoAdapter(MinioClient minioClient, MinioProperties props) {
        this.minioClient = minioClient;
        this.props = props;
    }

    @Override
    public ArchivoSubido subirImagen(Long ticketId, String nombreOriginal, String contentType,
                                     byte[] contenido) {
        if (!props.habilitado()) {
            throw new IllegalStateException("El almacenamiento MinIO esta deshabilitado.");
        }
        String tipoNormalizado = contentType == null ? "" : contentType.toLowerCase(Locale.ROOT);
        String extension = EXTENSIONES.getOrDefault(tipoNormalizado, ".bin");
        String objectKey = "tickets/" + ticketId + "/" + UUID.randomUUID() + extension;
        String nombreLimpio = (nombreOriginal == null || nombreOriginal.isBlank())
                ? "evidencia" + extension
                : nombreOriginal.trim();

        try {
            asegurarBucket();
            minioClient.putObject(PutObjectArgs.builder()
                    .bucket(props.bucket())
                    .object(objectKey)
                    .stream(new ByteArrayInputStream(contenido), contenido.length, -1)
                    .contentType(tipoNormalizado)
                    .build());
            return new ArchivoSubido(objectKey, nombreLimpio, tipoNormalizado);
        } catch (Exception ex) {
            log.error("Error al subir imagen a MinIO (bucket={}, key={}): {}",
                    props.bucket(), objectKey, ex.getMessage());
            throw new IllegalStateException(
                    "No se pudo guardar la imagen en el almacenamiento MinIO.", ex);
        }
    }

    @Override
    public String obtenerUrlLectura(String objectKey) {
        if (!props.habilitado() || objectKey == null || objectKey.isBlank()) {
            return null;
        }
        try {
            int expiracion = props.expiracionUrlSeg() > 0 ? props.expiracionUrlSeg() : 7200;
            return minioClient.getPresignedObjectUrl(GetPresignedObjectUrlArgs.builder()
                    .method(Method.GET)
                    .bucket(props.bucket())
                    .object(objectKey)
                    .expiry(expiracion, TimeUnit.SECONDS)
                    .build());
        } catch (Exception ex) {
            log.warn("No se pudo generar la URL prefirmada en MinIO para {}: {}",
                    objectKey, ex.getMessage());
            return null;
        }
    }

    private void asegurarBucket() throws Exception {
        boolean existe = minioClient.bucketExists(BucketExistsArgs.builder()
                .bucket(props.bucket())
                .build());
        if (!existe) {
            minioClient.makeBucket(MakeBucketArgs.builder()
                    .bucket(props.bucket())
                    .build());
            log.info("Bucket MinIO creado automaticamente: {}", props.bucket());
        }
    }
}
