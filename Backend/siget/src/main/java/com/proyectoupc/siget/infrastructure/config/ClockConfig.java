package com.proyectoupc.siget.infrastructure.config;

import java.time.Clock;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Reloj de la aplicacion.
 *
 * TD-03: el tiempo se inyecta, nunca se llama a {@code Instant.now()} en el
 * dominio, para que las pruebas de SLA y de fechas sean deterministas.
 */
@Configuration
public class ClockConfig {

    @Bean
    public Clock reloj() {
        return Clock.systemUTC();
    }
}
