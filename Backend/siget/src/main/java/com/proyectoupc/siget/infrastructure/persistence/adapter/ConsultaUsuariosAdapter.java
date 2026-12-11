package com.proyectoupc.siget.infrastructure.persistence.adapter;

import java.util.Optional;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.proyectoupc.siget.application.dto.TicketsDto.UsuarioDTO;
import com.proyectoupc.siget.application.dto.TicketsDto.UsuarioResumenDTO;
import com.proyectoupc.siget.domain.enums.CodigoRol;
import com.proyectoupc.siget.domain.repository.TicketsPorts;
import com.proyectoupc.siget.infrastructure.persistence.repository.UsuarioJpaRepository;

/**
 * Consulta de usuarios para el modulo de tickets (puertos propios).
 */
@Component
public class ConsultaUsuariosAdapter implements TicketsPorts.ConsultaUsuarios {

    private final UsuarioJpaRepository usuarios;

    public ConsultaUsuariosAdapter(UsuarioJpaRepository usuarios) {
        this.usuarios = usuarios;
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<UsuarioResumenDTO> resumen(Long id) {
        return usuarios.findById(id).map(entidad -> new UsuarioResumenDTO(entidad.getId(),
                entidad.getNombres() + " " + entidad.getApellidos()));
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<UsuarioDTO> usuario(Long id) {
        return usuarios.findById(id).map(entidad -> new UsuarioDTO(entidad.getId(),
                entidad.getNombres() + " " + entidad.getApellidos(), entidad.getEmail(),
                CodigoRol.valueOf(entidad.getRol().getCodigo()), entidad.isActivo()));
    }
}
