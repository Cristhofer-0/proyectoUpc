package com.proyectoupc.siget.infrastructure.persistence.entity;

import java.time.Instant;
import java.util.HashSet;
import java.util.Set;

import com.proyectoupc.siget.domain.enums.CodigoPermiso;
import com.proyectoupc.siget.domain.enums.CodigoRol;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;

/**
 * Entidad JPA de la tabla {@code roles}.
 *
 * Los codigos de rol y permiso se traducen a los enums del dominio; si la base
 * de datos tuviera un valor desconocido, la lectura falla (fail fast).
 */
@Entity
@Table(name = "roles")
public class RolJpaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "codigo", nullable = false)
    private String codigo;

    @Column(name = "nombre", nullable = false)
    private String nombre;

    @Column(name = "descripcion")
    private String descripcion;

    @ManyToMany(fetch = FetchType.EAGER)
    @JoinTable(name = "rol_permiso",
            joinColumns = @JoinColumn(name = "rol_id"),
            inverseJoinColumns = @JoinColumn(name = "permiso_id"))
    private Set<PermisoJpaEntity> permisos = new HashSet<>();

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

    public Set<PermisoJpaEntity> getPermisos() {
        return permisos;
    }

    public CodigoRol codigoDominio() {
        return CodigoRol.valueOf(codigo);
    }

    public Set<CodigoPermiso> permisosDominio() {
        Set<CodigoPermiso> resultado = new HashSet<>();
        for (PermisoJpaEntity permiso : permisos) {
            resultado.add(CodigoPermiso.valueOf(permiso.getCodigo()));
        }
        return resultado;
    }

    /** Relacion inversa para la carga de permisos. */
    @OneToMany(mappedBy = "rol")
    private Set<UsuarioJpaEntity> usuarios;

    public Set<UsuarioJpaEntity> getUsuarios() {
        return usuarios;
    }
}
