package com.proyectoupc.siget.infrastructure.security;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

import com.proyectoupc.siget.application.port.out.AuthPorts.PasswordHasher;

/**
 * Hash de contrasenas con BCrypt. El hash nunca sale en ninguna respuesta ni
 * log (RN-AUT-03).
 */
@Component
public class BcryptPasswordHasher implements PasswordHasher {

    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    @Override
    public String hash(String password) {
        return encoder.encode(password);
    }

    @Override
    public boolean verificar(String password, String hash) {
        if (password == null || hash == null) {
            return false;
        }
        return encoder.matches(password, hash);
    }
}
