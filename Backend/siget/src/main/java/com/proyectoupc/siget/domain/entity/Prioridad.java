package com.proyectoupc.siget.domain.entity;

/**
 * Prioridad del ticket con su SLA en minutos (PLAN.md 4.3).
 *
 * Invariantes: {@code tiempoRespuesta > 0} y
 * {@code tiempoResolucion >= tiempoRespuesta}. Editar la prioridad NO altera
 * los tickets ya creados: el limite se toma como snapshot al registrar el
 * ticket (RN-CAT-04).
 */
public class Prioridad {

    private final Long id;
    private String nombre;
    private int nivel;
    private int tiempoRespuestaMin;
    private int tiempoResolucionMin;
    private String descripcion;
    private boolean activo;

    public Prioridad(Long id, String nombre, int nivel, int tiempoRespuestaMin,
                     int tiempoResolucionMin, String descripcion, boolean activo) {
        validar(tiempoRespuestaMin, tiempoResolucionMin);
        this.id = id;
        this.nombre = nombre;
        this.nivel = nivel;
        this.tiempoRespuestaMin = tiempoRespuestaMin;
        this.tiempoResolucionMin = tiempoResolucionMin;
        this.descripcion = descripcion;
        this.activo = activo;
    }

    public static Prioridad nueva(String nombre, int nivel, int tiempoRespuestaMin,
                                  int tiempoResolucionMin, String descripcion) {
        return new Prioridad(null, nombre, nivel, tiempoRespuestaMin, tiempoResolucionMin,
                descripcion, true);
    }

    private static void validar(int tiempoRespuesta, int tiempoResolucion) {
        if (tiempoRespuesta <= 0) {
            throw new IllegalArgumentException("El tiempo de respuesta debe ser mayor que cero.");
        }
        if (tiempoResolucion < tiempoRespuesta) {
            throw new IllegalArgumentException(
                    "El tiempo de resolucion no puede ser menor que el tiempo de respuesta.");
        }
    }

    public Long getId() {
        return id;
    }

    public String getNombre() {
        return nombre;
    }

    public int getNivel() {
        return nivel;
    }

    public int getTiempoRespuestaMin() {
        return tiempoRespuestaMin;
    }

    public int getTiempoResolucionMin() {
        return tiempoResolucionMin;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public boolean isActivo() {
        return activo;
    }

    public void activar() {
        this.activo = true;
    }

    public void desactivar() {
        this.activo = false;
    }

    public void editar(String nombre, int nivel, int tiempoRespuestaMin, int tiempoResolucionMin,
                       String descripcion) {
        validar(tiempoRespuestaMin, tiempoResolucionMin);
        this.nombre = nombre;
        this.nivel = nivel;
        this.tiempoRespuestaMin = tiempoRespuestaMin;
        this.tiempoResolucionMin = tiempoResolucionMin;
        this.descripcion = descripcion;
    }
}
