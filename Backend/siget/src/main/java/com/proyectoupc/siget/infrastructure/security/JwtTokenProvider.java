package com.proyectoupc.siget.infrastructure.security;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.List;
import java.util.Set;

import javax.crypto.SecretKey;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import com.proyectoupc.siget.application.port.out.AuthPorts.TokenProvider;
import com.proyectoupc.siget.domain.enums.CodigoPermiso;
import com.proyectoupc.siget.domain.enums.CodigoRol;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

/**
 * Emision y validacion de tokens JWT (HS256).
 *
 * El secreto llega por entorno ({@code SIGET_JWT_SECRET}) y nunca se versiona
 * (PLAN.md 8.1).
 */
@Component
public class JwtTokenProvider implements TokenProvider {

    private final SecretKey clave;
    private final long expiracionMin;

    public JwtTokenProvider(@Value("${siget.seguridad.jwt.secreto}") String secreto,
                            @Value("${siget.seguridad.jwt.expiracion-min:60}") long expiracionMin) {
        if (secreto == null || secreto.isBlank()) {
            throw new IllegalStateException(
                    "Falta siget.seguridad.jwt.secreto (variable de entorno SIGET_JWT_SECRET).");
        }
        byte[] bytes = secreto.getBytes(StandardCharsets.UTF_8);
        if (bytes.length < 32) {
            throw new IllegalStateException("El secreto JWT debe tener al menos 32 bytes.");
        }
        this.clave = Keys.hmacShaKeyFor(bytes);
        this.expiracionMin = expiracionMin;
    }

    @Override
    public TokenGenerado generar(Long usuarioId, CodigoRol rol, Set<CodigoPermiso> permisos) {
        Instant ahora = Instant.now();
        String token = Jwts.builder()
                .subject(String.valueOf(usuarioId))
                .claim("rol", rol.name())
                .claim("permisos", permisos.stream().map(Enum::name).sorted().toList())
                .issuedAt(Date.from(ahora))
                .expiration(Date.from(ahora.plusSeconds(expiracionMin * 60)))
                .signWith(clave, Jwts.SIG.HS256)
                .compact();
        return new TokenGenerado(token, expiracionMin * 60);
    }

    /** Identificador del usuario del token, o null si el token no es valido. */
    public Long usuarioId(String token) {
        try {
            Claims claims = claims(token);
            return Long.valueOf(claims.getSubject());
        } catch (JwtException | IllegalArgumentException ex) {
            return null;
        }
    }

    public boolean esValido(String token) {
        try {
            claims(token);
            return true;
        } catch (JwtException | IllegalArgumentException ex) {
            return false;
        }
    }

    public List<String> permisos(String token) {
        Claims claims = claims(token);
        Object valor = claims.get("permisos");
        return valor instanceof List<?> lista
                ? lista.stream().map(Object::toString).toList() : List.of();
    }

    private Claims claims(String token) {
        return Jwts.parser().verifyWith(clave).build().parseSignedClaims(token).getPayload();
    }
}
