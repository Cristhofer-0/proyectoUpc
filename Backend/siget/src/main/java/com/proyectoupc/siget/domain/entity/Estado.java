package com.proyectoupc.siget.domain.entity;

/**
 * Estado del ciclo de vida de un ticket (catalogo administrable).
 *
 * Los estados de sistema ({@code esSistema}) no se eliminan ni cambian de
 * codigo: solo se editan sus atributos de presentacion (RN-CAT-05).
 */
public class Estado {

    private final Long id;
    private final String codigo;
    private final boolean esSistema;
    private String nombre;
    private String descripcion;
    private String color;
    private int orden;
    private final boolean esInicial;
    private final boolean esFinal;
    private final boolean pausaSla;
    private boolean activo;

    public Estado(Long id, String codigo, String nombre, String descripcion, String color,
                  int orden, boolean esInicial, boolean esFinal, boolean pausaSla,
                  boolean esSistema, boolean activo) {
        this.id = id;
        this.codigo = codigo;
        this.nombre = nombre;
        this.descripcion = descripcion;
        this.color = color;
        this.orden = orden;
        this.esInicial = esInicial;
        this.esFinal = esFinal;
        this.pausaSla = pausaSla;
        this.esSistema = esSistema;
        this.activo = activo;
    }

    public Long getId() {
        return id;
    }

    public String getCodigo() {
        return codigo;
    }

    public String getNombre() {
        return nombre;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public String getColor() {
        return color;
    }

    public int getOrden() {
        return orden;
    }

    public boolean isEsInicial() {
        return esInicial;
    }

    public boolean isEsFinal() {
        return esFinal;
    }

    public boolean isPausaSla() {
        return pausaSla;
    }

    public boolean isEsSistema() {
        return esSistema;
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

    /** Solo atributos de presentacion: el codigo y los flags del sistema no se tocan. */
    public void editarPresentacion(String nombre, String descripcion, String color, int orden) {
        this.nombre = nombre;
        this.descripcion = descripcion;
        this.color = color;
        this.orden = orden;
    }
}
