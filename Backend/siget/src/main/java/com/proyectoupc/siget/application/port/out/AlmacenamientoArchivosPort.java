package com.proyectoupc.siget.application.port.out;

/**
 * Puerto de salida para almacenamiento de archivos adjuntos (S3 / MinIO).
 */
public interface AlmacenamientoArchivosPort {

    record ArchivoSubido(String objectKey, String nombreOriginal, String contentType) {
    }

    /** Sube una imagen de evidencia asociada a un ticket y devuelve sus metadatos. */
    ArchivoSubido subirImagen(Long ticketId, String nombreOriginal, String contentType, byte[] contenido);

    /** Genera una URL temporal de lectura (prefirmada) para el objeto almacenado, o null si no aplica. */
    String obtenerUrlLectura(String objectKey);
}
