package com.proyectoupc.siget.domain.entity;

/**
 * Categoria de ticket (catalogo administrable).
 *
 * El nombre es unico sin distinguir mayusculas (RN-CAT-02).
 */
public class Categoria {

    private final Long id;
    private String nombre;
    private String descripcion;
    private boolean activo;

    public Categoria(Long id, String nombre, String descripcion, boolean activo) {
        this.id = id;
        this.nombre = nombre;
        this.descripcion = descripcion;
        this.activo = activo;
    }

    public static Categoria nueva(String nombre, String descripcion) {
        return new Categoria(null, nombre, descripcion, true);
    }

    public Long getId() {
        return id;
    }

    public String getNombre() {
        return nombre;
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

    /** Baja logica (RN-CAT-03): el registro se conserva para el historico. */
    public void desactivar() {
        this.activo = false;
    }

    public void renombrar(String nombre, String descripcion) {
        this.nombre = nombre;
        this.descripcion = descripcion;
    }
}
