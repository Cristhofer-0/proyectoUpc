package com.proyectoupc.siget.infrastructure.security;

import java.io.IOException;
import java.util.List;

import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.proyectoupc.siget.application.dto.ActorAutenticado;
import com.proyectoupc.siget.application.port.out.AuthPorts.ConsultaUsuarioAutenticable;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Filtro que valida el token JWT y carga el usuario en el contexto de
 * seguridad.
 *
 * RN-AUT-06: en cada peticion se comprueba que el usuario siga activo, de modo
 * que una baja bloquea el acceso de inmediato.
 */
@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtTokenProvider tokenProvider;
    private final ConsultaUsuarioAutenticable consultaUsuario;

    public JwtAuthenticationFilter(JwtTokenProvider tokenProvider,
                                   ConsultaUsuarioAutenticable consultaUsuario) {
        this.tokenProvider = tokenProvider;
        this.consultaUsuario = consultaUsuario;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String encabezado = request.getHeader("Authorization");
        if (encabezado != null && encabezado.startsWith("Bearer ")) {
            autenticar(encabezado.substring(7).trim());
        }
        filterChain.doFilter(request, response);
    }

    private void autenticar(String token) {
        if (token.isEmpty() || SecurityContextHolder.getContext().getAuthentication() != null) {
            return;
        }
        Long usuarioId = tokenProvider.usuarioId(token);
        if (usuarioId == null) {
            return;
        }
        consultaUsuario.porId(usuarioId)
                .filter(usuario -> usuario.activo())
                .ifPresent(usuario -> {
                    ActorAutenticado actor = new ActorAutenticado(usuario.id(), usuario.email(),
                            usuario.nombreCompleto(), usuario.rol(), usuario.permisos());
                    List<SimpleGrantedAuthority> autoridades = usuario.permisos().stream()
                            .map(permiso -> new SimpleGrantedAuthority("PERMISO_" + permiso.name()))
                            .toList();
                    SecurityContextHolder.getContext().setAuthentication(
                            new org.springframework.security.authentication.UsernamePasswordAuthenticationToken(
                                    actor, token, autoridades));
                });
    }
}
