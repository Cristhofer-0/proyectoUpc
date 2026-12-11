package com.proyectoupc.siget.infrastructure.config;

import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.servers.Server;
import io.swagger.v3.oas.models.tags.Tag;

/**
 * Configuracion transversal: OpenAPI y CORS.
 *
 * La UI de Swagger esta habilitada por defecto en desarrollo local y se
 * deshabilita en el perfil {@code prod} (application-prod.yml).
 */
@Configuration
public class OpenApiConfig {

    public static final String ESQUEMA_SEGURIDAD = "bearerAuth";

    private final String origenPermitido;

    public OpenApiConfig(@Value("${siget.cors.origen-permitido}") String origenPermitido) {
        this.origenPermitido = origenPermitido;
    }

    @Bean
    public OpenAPI sigetOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("API REST de SIGET")
                        .version("1.0.0")
                        .description("Sistema de Gestion de Tickets de Soporte Tecnico. "
                                + "Autenticacion JWT stateless: inicia sesion en /api/auth/login "
                                + "y usa el token con el boton Authorize.")
                        .contact(new Contact()
                                .name("Equipo de desarrollo")
                                .email("soporte@siget.local"))
                        .license(new License()
                                .name("Uso educativo")))
                .servers(List.of(new Server()
                        .url("http://localhost:8080")
                        .description("Servidor local de desarrollo")))
                .components(new Components().addSecuritySchemes(ESQUEMA_SEGURIDAD,
                        new SecurityScheme()
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")
                                .description("Token JWT obtenido en /api/auth/login")))
                .addSecurityItem(new SecurityRequirement().addList(ESQUEMA_SEGURIDAD))
                .tags(List.of(
                        new Tag().name("Autenticacion")
                                .description("Inicio de sesion con JWT y consulta del usuario autenticado"),
                        new Tag().name("Tickets")
                                .description("Registro, consulta, asignacion, cambio de estado, reapertura y bitacora de tickets"),
                        new Tag().name("Usuarios")
                                .description("Gestion de usuarios, tecnicos y catalogo de roles"),
                        new Tag().name("Catalogos - Categorias")
                                .description("Operaciones CRUD de categorias de tickets"),
                        new Tag().name("Catalogos - Prioridades")
                                .description("Operaciones CRUD de prioridades y tiempos de SLA"),
                        new Tag().name("Catalogos - Estados")
                                .description("Operaciones CRUD de estados del flujo de tickets"),
                        new Tag().name("Reportes")
                                .description("Tablero de indicadores y metricas del area de soporte")));
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuracion = new CorsConfiguration();
        configuracion.setAllowedOrigins(List.of(origenPermitido));
        configuracion.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE"));
        configuracion.setAllowedHeaders(List.of("Authorization", "Content-Type"));
        configuracion.setAllowCredentials(true);
        configuracion.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource fuente = new UrlBasedCorsConfigurationSource();
        fuente.registerCorsConfiguration("/api/**", configuracion);
        return fuente;
    }
}
