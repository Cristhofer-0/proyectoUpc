package com.proyectoupc.siget.domain.entity;

import com.proyectoupc.siget.domain.valueobject.Email;

import java.time.Instant;

/**
 * Usuario del sistema.
 *
 * Invariantes: el correo es unico, la contrasena solo viaja como hash (RN-AUT-03)
 * y un usuario desactivado no puede autenticarse (RN-AUT-02 / RN-AUT-06).
 */
public class Usuario {

    private final Long id;
    private final String nombres;
    private final String apellidos;
    private Email email;
    private String passwordHash;
    private Rol rol;
    private boolean activo;
    private final Instant creadoEn;
    private Instant actualizadoEn;
    private Instant ultimoLogin;

    public Usuario(Long id, String nombres, String apellidos, Email email, String passwordHash,
                   Rol rol, boolean activo, Instant creadoEn, Instant ultimoLogin) {
        this.id = id;
        this.nombres = nombres;
        this.apellidos = apellidos;
        this.email = email;
        this.passwordHash = passwordHash;
        this.rol = rol;
        this.activo = activo;
        this.creadoEn = creadoEn;
        this.actualizadoEn = creadoEn;
        this.ultimoLogin = ultimoLogin;
    }

    public static Usuario nuevo(String nombres, String apellidos, Email email, String passwordHash,
                                Rol rol, Instant ahora) {
        return new Usuario(null, nombres, apellidos, email, passwordHash, rol, true, ahora, null);
    }

    public Long getId() {
        return id;
    }

    public String getNombres() {
        return nombres;
    }

    public String getApellidos() {
        return apellidos;
    }

    public Email getEmail() {
        return email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public Rol getRol() {
        return rol;
    }

    public boolean isActivo() {
        return activo;
    }

    public Instant getCreadoEn() {
        return creadoEn;
    }

    public Instant getActualizadoEn() {
        return actualizadoEn;
    }

    public void marcarActualizado(Instant momento) {
        this.actualizadoEn = momento;
    }

    public Instant getUltimoLogin() {
        return ultimoLogin;
    }

    public String getNombreCompleto() {
        return nombres + " " + apellidos;
    }

    public void desactivar() {
        this.activo = false;
    }

    public void activar() {
        this.activo = true;
    }

    public void cambiarRol(Rol nuevoRol) {
        this.rol = nuevoRol;
    }

    public void cambiarEmail(Email nuevoEmail) {
        this.email = nuevoEmail;
    }

    public void cambiarPasswordHash(String hash) {
        this.passwordHash = hash;
    }

    public void registrarLogin(Instant momento) {
        this.ultimoLogin = momento;
    }
}
