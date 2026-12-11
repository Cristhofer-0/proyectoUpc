# PLAN.md — SIGET Backend

**Sistema de Gestión de Tickets de Soporte Técnico · Spring Boot · Clean Architecture**

> Alcance de este documento: **solo backend** (API REST, servicios, dominio, persistencia, seguridad, pruebas e infraestructura).
> El frontend (Angular) solo se menciona como consumidor del contrato de la API.

---

## Tabla de contenido

1. [Resumen y alcance](#1-resumen-y-alcance)
2. [Stack y decisiones técnicas](#2-stack-y-decisiones-técnicas)
3. [Arquitectura (Clean Architecture)](#3-arquitectura-clean-architecture)
4. [Modelo de dominio](#4-modelo-de-dominio)
5. [Modelo de datos y migraciones](#5-modelo-de-datos-y-migraciones)
6. [Reglas de negocio por historia de usuario](#6-reglas-de-negocio-por-historia-de-usuario)
7. [Contrato de la API REST](#7-contrato-de-la-api-rest)
8. [Seguridad](#8-seguridad)
9. [Manejo de errores](#9-manejo-de-errores)
10. [Reportes e indicadores](#10-reportes-e-indicadores)
11. [Estrategia de pruebas y calidad](#11-estrategia-de-pruebas-y-calidad)
12. [Configuración, Docker y CI](#12-configuración-docker-y-ci)
13. [Plan de implementación por fases](#13-plan-de-implementación-por-fases)
14. [Definition of Done](#14-definition-of-done)
15. [Supuestos, ambigüedades y preguntas abiertas](#15-supuestos-ambigüedades-y-preguntas-abiertas)
16. [Riesgos](#16-riesgos)

---

## 1. Resumen y alcance

### 1.1 Problema de negocio

El seguimiento de tickets de soporte se hace hoy en hojas de cálculo y documentos de texto sin vínculo entre sí. Resultado: estados desactualizados, historial no reconstruible, tiempos de respuesta/resolución no medibles y SLA no verificable.

### 1.2 Qué debe resolver el backend

| # | Capacidad | Responsabilidad del backend |
|---|-----------|-----------------------------|
| 1 | Registro estructurado de tickets | Validar, generar código correlativo único, estado inicial y límites SLA |
| 2 | Control del ciclo de vida | Aplicar **en el servidor** la máquina de estados y bloquear transiciones inválidas |
| 3 | Trazabilidad | Bitácora **append-only** con autor, fecha/hora y detalle de cada evento |
| 4 | Asignación | Asignar/reasignar técnicos con evidencia de responsable y fecha |
| 5 | SLA | Calcular primera respuesta, resolución y vencimiento frente al SLA de la prioridad |
| 6 | Seguridad | Autenticación JWT + autorización por rol y por propiedad del recurso |
| 7 | Indicadores | Consultas agregadas confiables para el tablero de gestión |
| 8 | Administración | CRUD de catálogos (categorías, prioridades, estados) y de usuarios/roles |

### 1.3 Roles del sistema

`SOLICITANTE` · `TECNICO` · `COORDINADOR` · `ADMINISTRADOR`

### 1.4 Historias de usuario cubiertas (backend)

| HU | Nombre | Prioridad | Módulo backend |
|----|--------|-----------|----------------|
| HU-001 | Autenticación y control de acceso | Alta | `auth` |
| HU-002 | Registro de ticket | Alta | `tickets` |
| HU-003 | Listado de tickets con filtros | Alta | `tickets` |
| HU-004 | Detalle de ticket (con historial) | Alta | `tickets` |
| HU-005 | Asignación de ticket a técnico | Alta | `tickets` |
| HU-006 | Cambio de estado con reglas de transición | Alta | `tickets` |
| HU-007 | Bitácora de avances y comentarios | Alta | `tickets` (subdominio bitácora) |
| HU-008 | Gestión de catálogos | Media | `catalogos` |
| HU-009 | Tablero de reportes e indicadores | Media | `reportes` |
| HU-010 | Reapertura de ticket | Media | `tickets` |
| HU-011 | Gestión de usuarios y roles | Media | `usuarios` |
| HU-012 | Paginación y ordenamiento | Media | transversal (`tickets`, `usuarios`) |

### 1.5 Fuera de alcance (v1)

Notificaciones por correo, adjuntos de archivos, SLA con calendario laboral/feriados, autoregistro de usuarios, SSO/OAuth externo, multi-organización.

---

## 2. Stack y decisiones técnicas

| Área | Decisión |
|------|----------|
| Lenguaje / runtime | Java 21 (LTS) |
| Framework | Spring Boot 3.x (última 3.x estable) |
| Build | Maven (wrapper incluido) |
| Persistencia | Spring Data JPA + Hibernate, **PostgreSQL 16** |
| Migraciones | **Flyway** (`db/migration`), `ddl-auto=validate` |
| Seguridad | Spring Security 6, JWT stateless (HS256, librería `jjwt`), BCrypt |
| Validación | Jakarta Bean Validation en la capa web + invariantes en dominio |
| Mapeo | Mapeadores manuales en `infrastructure.persistence.mapper` |
| Documentación API | springdoc-openapi (Swagger UI **solo en perfil `dev`**) |
| Pruebas | JUnit 5, Mockito, AssertJ, Spring Test/MockMvc, Testcontainers (PostgreSQL), ArchUnit |
| Cobertura / calidad | JaCoCo (umbral ≥ 95 %), SonarQube |
| API manual | Postman (colección versionada en el repo) |
| Contenedores | Dockerfile multi-stage + `docker-compose` (backend + PostgreSQL) |
| IDE | IntelliJ IDEA |

### Decisiones de diseño clave

| ID | Decisión | Motivo |
|----|----------|--------|
| TD-01 | Modelo de dominio **separado** de las entidades JPA | Dominio sin dependencia de frameworks (Clean Architecture real). Los mappers son pocos y se escriben a mano, sin depender del procesador de anotaciones |
| TD-02 | Un caso de uso = una clase con una sola operación pública | Alta cohesión, pruebas unitarias triviales |
| TD-03 | `Clock` inyectado (nunca `Instant.now()` directo) | Pruebas deterministas de SLA y fechas |
| TD-04 | Fechas en `Instant` / `timestamptz` (UTC); zona de negocio `America/Lima` solo para filtros por día y reportes | Evita errores de zona horaria |
| TD-05 | IDs `BIGINT` identity; código de ticket visible `TCK-AAAA-NNNNNN` desde una secuencia de BD | Unicidad garantizada por BD, no por la aplicación |
| TD-06 | Bloqueo optimista (`@Version`) en `Ticket` | Dos cambios concurrentes → uno falla con 409, nunca se pierde un cambio |
| TD-07 | Bajas **lógicas** (`activo=false`) en usuarios y catálogos | Preserva integridad histórica y trazabilidad |
| TD-08 | Reglas de negocio **solo en servidor**; el cliente nunca envía estado, código, autor ni fechas | La regla se cumple aunque se invoque la API directamente |
| TD-09 | Excepción pragmática a la pureza: la capa `application` puede usar `@Service` y `@Transactional` | Evita crear un decorador transaccional por cada caso de uso; ArchUnit sigue prohibiendo web/JPA/security |

---

## 3. Arquitectura (Clean Architecture)

### 3.1 Capas y regla de dependencia

```
        ┌────────────────────────────────────────────┐
        │  INFRASTRUCTURE  (adaptadores)             │
        │  web · persistence · security · config     │
        │   ┌────────────────────────────────────┐   │
        │   │  APPLICATION  (casos de uso)       │   │
        │   │  puertos in/out · commands/results │   │
        │   │   ┌────────────────────────────┐   │   │
        │   │   │  DOMAIN                    │   │   │
        │   │   │  entidades · VOs · reglas  │   │   │
        │   │   └────────────────────────────┘   │   │
        │   └────────────────────────────────────┘   │
        └────────────────────────────────────────────┘
        Las dependencias apuntan SIEMPRE hacia adentro.
```

| Capa | Contiene | Puede depender de | Prohibido |
|------|----------|-------------------|-----------|
| `domain` | Entidades, value objects, enums, servicios de dominio, excepciones de dominio y puertos de salida | Solo JDK | Spring, JPA, Jackson, Lombok, cualquier framework |
| `application` | Casos de uso (`service`), puertos de entrada (`port/in`) y salida (`port/out`), DTOs, commands y results | `domain` | `jakarta.persistence`, `org.springframework.web`, `org.springframework.security`, `org.springframework.data` |
| `api` | Controllers REST, DTOs de request/response, formato de error y translation de excepciones | `application` | Reglas de negocio, acceso directo a repositorios |
| `infrastructure` | Adaptadores JPA, filtro JWT, configuracion y datos de arranque | `application`, `domain`, frameworks | Contener reglas de negocio |

La estructura es **por capas, no por modulo funcional**: todo el dominio vive en
`domain/`, todos los casos de uso en `application/`, los controladores en `api/` y
los adaptadores tecnicos en `infrastructure/`.

### 3.2 Estructura de paquetes (por capa)

```
siget/
├── pom.xml
├── Dockerfile
├── docker-compose.yml
├── PLAN.md
├── postman/                         # coleccion + environment
├── docs/                            # resultados de pruebas, evidencias
└── src/
    ├── main/
    │   ├── java/com/proyectoupc/siget/
    │   │   ├── SigetApplication.java
    │   │   │
    │   │   ├── domain/              # nucleo: solo JDK, sin frameworks
    │   │   │   ├── entity/          # Usuario, Rol, Categoria, Prioridad, Estado,
    │   │   │   │                    # Transicion, Ticket (agregado), EntradaBitacora
    │   │   │   ├── valueobject/     # Email, CodigoTicket, EstadoSla, AccionesPermitidas
    │   │   │   ├── enums/           # CodigoRol, CodigoPermiso, CodigoEstado,
    │   │   │   │                    # CodigoError, TipoBitacora
    │   │   │   ├── exception/       # DomainException, BusinessRuleException,
    │   │   │   │                    # NotFoundException, AccesoDenegadoException, ...
    │   │   │   ├── repository/      # puertos de salida (interfaces de repositorio
    │   │   │   │                    # y de consulta: TicketRepository, BitacoraRepository,
    │   │   │   │                    # UsuarioRepository, ConsultaCatalogos, ...)
    │   │   │   └── service/         # FlujoEstados, CalculadoraSla, PoliticaAccesoTicket
    │   │   │
    │   │   ├── application/         # casos de uso (orquestacion)
    │   │   │   ├── dto/             # commands, queries, results, ActorAutenticado,
    │   │   │   │                    # PaginaSolicitud, PaginaResultado
    │   │   │   ├── port/in/         # interfaces de casos de uso (puertos de entrada)
    │   │   │   ├── port/out/        # puertos de salida no persistentes
    │   │   │   │                    # (TokenProvider, PasswordHasher)
    │   │   │   └── service/         # implementaciones de los casos de uso
    │   │   │
    │   │   ├── api/                 # capa HTTP (adaptador de entrada)
    │   │   │   ├── controller/      # AuthController, TicketController, BitacoraController,
    │   │   │   │                    # CategoriaController, UsuarioController, ReporteController
    │   │   │   ├── dto/             # request/response + ApiError
    │   │   │   └── GlobalExceptionHandler
    │   │   │
    │   │   └── infrastructure/      # adaptadores tecnicos
    │   │       ├── config/          # ClockConfig, OpenApiConfig, CorsConfig
    │   │       ├── persistence/
    │   │       │   ├── entity/      # entidades JPA
    │   │       │   ├── repository/  # Spring Data
    │   │       │   ├── adapter/     # implementaciones de los puertos de domain/repository
    │   │       │   └── mapper/      # mappers JPA <-> dominio
    │   │       └── security/        # JwtTokenProvider, JwtAuthenticationFilter,
    │   │                            # SecurityConfig, handlers 401/403
    │   │
    │   └── resources/
    │       ├── application.yml · application-dev.yml · application-prod.yml
    │       └── db/migration/        # V1__esquema.sql · V2__datos_referencia.sql · …
    │
    └── test/
        ├── java/com/proyectoupc/siget/…     # espejo de main (*Test unitarias, *IT integracion)
        └── java/com/proyectoupc/siget/architecture/ArquitecturaTest.java   # ArchUnit
```

### 3.3 Reglas de arquitectura verificadas automáticamente (ArchUnit)

- `..domain..` no importa `org.springframework..`, `jakarta.persistence..`, `com.fasterxml..`.
- `..application..` no importa `..infrastructure..`, `..api..`, `jakarta.persistence..`, `org.springframework.web..`, `org.springframework.security..`, `org.springframework.data..`.
- `..api..` no importa `..infrastructure..` (los controllers no conocen los adaptadores).
- Los controllers solo dependen de **puertos de entrada** (`application.port.in`), nunca de repositorios ni de entidades JPA.
- Entidades JPA y DTOs web no aparecen en firmas de `domain` ni `application`.
- Los casos de uso hablan con datos ajenos (catalogos, usuarios) solo mediante los puertos de salida declarados en `domain.repository`.

### 3.4 Convenciones

- DTOs, commands y results como `record` inmutables.
- Nombres de endpoints y JSON en español (alineado al negocio): `/api/tickets`, `estado`, `prioridad`, `creadoEn`.
- Códigos de error máquina estables (ver §9) además del mensaje legible.
- Sin lógica en controllers: validar entrada → invocar puerto → mapear respuesta.
- Un caso de uso orquesta; **la regla vive en el dominio** (ej. `Ticket.cambiarEstado(...)`, no en el servicio).
- Commits convencionales (`feat:`, `fix:`, `test:`, `refactor:`), ramas por historia (`feature/HU-006-cambio-estado`), PR con CI verde.

---

## 4. Modelo de dominio

### 4.1 Entidades y value objects

| Elemento | Tipo | Atributos principales | Comportamiento / invariantes |
|----------|------|-----------------------|------------------------------|
| `Ticket` | Agregado raíz | id, codigo, titulo, descripcion, categoria, prioridad, estado, solicitante, tecnicoAsignado?, creadoEn, fechaAsignacion?, fechaPrimeraRespuesta?, fechaResolucion?, fechaCierre?, limiteRespuesta, limiteResolucion, pausaDesde?, tiempoPausadoSeg, cantidadReaperturas, version | `registrar()`, `asignarA()`, `cambiarEstado()`, `reabrir()`, `registrarPrimeraRespuesta()` |
| `EntradaBitacora` | Entidad inmutable | id, ticketId, tipo, autor, creadoEn, comentario?, estadoAnterior?, estadoNuevo?, tecnicoAnterior?, tecnicoNuevo? | Sin setters; solo se crea, nunca se modifica ni elimina |
| `Usuario` | Entidad | id, nombres, apellidos, email, passwordHash, rol, activo, creadoEn, ultimoLogin? | `desactivar()`, `cambiarRol()`, email único |
| `Rol` / `Permiso` | Entidad | codigo, nombre, permisos | Rol ↔ N permisos |
| `Categoria` | Entidad | id, nombre, descripcion, activo | Nombre único |
| `Prioridad` | Entidad | id, nombre, nivel, tiempoRespuesta (min), tiempoResolucion (min), activo | `tiempoRespuesta > 0`, `tiempoResolucion ≥ tiempoRespuesta` |
| `Estado` | Entidad | id, codigo, nombre, color, orden, esInicial, esFinal, pausaSla, esSistema, activo | Los estados de sistema no se eliminan ni cambian de código |
| `Transicion` | Entidad | estadoOrigen, estadoDestino, rolesPermitidos | Define el grafo de estados; par origen/destino único |
| `CodigoTicket` | VO | `TCK-AAAA-NNNNNN` | Formato validado |
| `Email` | VO | valor normalizado (minúsculas) | Formato válido |

### 4.2 Estados y transiciones (semilla inicial)

Estados de sistema: `NUEVO` (inicial) · `EN_ANALISIS` · `EN_ATENCION` · `EN_ESPERA_TERCEROS` (pausa SLA) · `RESUELTO` · `CERRADO` (final) · `REABIERTO`.

| Origen | Destino | Roles permitidos | Vía |
|--------|---------|------------------|-----|
| NUEVO | EN_ANALISIS | TECNICO*, COORDINADOR | `PATCH /estado` |
| EN_ANALISIS | EN_ATENCION | TECNICO*, COORDINADOR | `PATCH /estado` |
| EN_ANALISIS | EN_ESPERA_TERCEROS | TECNICO*, COORDINADOR | `PATCH /estado` |
| EN_ATENCION | EN_ESPERA_TERCEROS | TECNICO*, COORDINADOR | `PATCH /estado` |
| EN_ATENCION | RESUELTO | TECNICO*, COORDINADOR | `PATCH /estado` |
| EN_ESPERA_TERCEROS | EN_ANALISIS | TECNICO*, COORDINADOR | `PATCH /estado` |
| EN_ESPERA_TERCEROS | EN_ATENCION | TECNICO*, COORDINADOR | `PATCH /estado` |
| RESUELTO | CERRADO | TECNICO*, COORDINADOR | `PATCH /estado` |
| RESUELTO | REABIERTO | SOLICITANTE (dueño) | `POST /reapertura` |
| CERRADO | REABIERTO | SOLICITANTE (dueño) | `POST /reapertura` |
| REABIERTO | EN_ANALISIS | TECNICO*, COORDINADOR | `PATCH /estado` |
| REABIERTO | EN_ATENCION | TECNICO*, COORDINADOR | `PATCH /estado` |

\* Solo el técnico **asignado** al ticket. `ADMINISTRADOR` puede ejecutar las mismas transiciones que `COORDINADOR` (no se salta la matriz).

Bloqueadas por diseño (ejemplos de prueba): `CERRADO → EN_ATENCION` (CP-001), `NUEVO → RESUELTO`, `NUEVO → CERRADO`, `RESUELTO → EN_ATENCION` (debe pasar por `REABIERTO`), cualquier transición al mismo estado.

### 4.3 Reglas de SLA (servicio de dominio `CalculadoraSla`)

| Concepto | Regla |
|----------|-------|
| `limiteRespuesta` | `creadoEn + prioridad.tiempoRespuesta` (snapshot al crear; cambiar la prioridad del catálogo **no** altera tickets existentes) |
| `limiteResolucion` | `creadoEn + prioridad.tiempoResolucion` |
| Primera respuesta | Primer evento del equipo de soporte: primer cambio de estado saliendo de `NUEVO` **o** primer comentario/avance de técnico/coordinador (lo que ocurra primero). La asignación **no** cuenta |
| Tiempo de primera respuesta | `fechaPrimeraRespuesta − creadoEn` |
| Pausa SLA | Al entrar a un estado con `pausaSla=true` se guarda `pausaDesde`; al salir se acumula en `tiempoPausadoSeg`. El límite de resolución efectivo = `limiteResolucion + tiempoPausado (+ pausa en curso)` |
| Tiempo de resolución | `fechaResolucion − creadoEn − tiempoPausado` |
| SLA respuesta cumplido | `fechaPrimeraRespuesta ≤ limiteRespuesta` |
| SLA resolución cumplido | `fechaResolucion ≤ limiteResolucionEfectivo` |
| Vencido (abierto) | Sin respuesta/resolución y `ahora > límite correspondiente` |
| Reapertura | Incrementa `cantidadReaperturas`, limpia `fechaCierre`; el límite de resolución **no se extiende** |

`CalculadoraSla` son funciones puras (reciben `Clock`/fechas) → 100 % testeable (CP-010).

---

## 5. Modelo de datos y migraciones

### 5.1 Tablas (PostgreSQL)

| Tabla | Columnas clave | Restricciones |
|-------|----------------|---------------|
| `roles` | id, codigo, nombre, descripcion | UK(codigo) |
| `permisos` | id, codigo, descripcion | UK(codigo) |
| `rol_permiso` | rol_id, permiso_id | PK compuesta, FKs |
| `usuarios` | id, nombres, apellidos, email, password_hash, rol_id, activo, creado_en, actualizado_en, ultimo_login | UK(lower(email)), FK rol |
| `categorias` | id, nombre, descripcion, activo | UK(lower(nombre)) |
| `prioridades` | id, nombre, nivel, tiempo_respuesta_min, tiempo_resolucion_min, activo | UK(nombre), UK(nivel), CHECK(tiempo_respuesta_min > 0), CHECK(tiempo_resolucion_min ≥ tiempo_respuesta_min) |
| `estados` | id, codigo, nombre, descripcion, color, orden, es_inicial, es_final, pausa_sla, es_sistema, activo | UK(codigo) |
| `transiciones` | id, estado_origen_id, estado_destino_id | UK(origen, destino), CHECK(origen ≠ destino) |
| `transicion_rol` | transicion_id, rol_id | PK compuesta |
| `tickets` | id, codigo, titulo, descripcion, categoria_id, prioridad_id, estado_id, solicitante_id, tecnico_id?, creado_en, actualizado_en, fecha_asignacion?, fecha_primera_respuesta?, fecha_resolucion?, fecha_cierre?, limite_respuesta, limite_resolucion, pausa_desde?, tiempo_pausado_seg, cantidad_reaperturas, version | UK(codigo), FKs, índices abajo |
| `bitacora` | id, ticket_id, tipo, autor_id, creado_en, comentario?, estado_anterior_id?, estado_nuevo_id?, tecnico_anterior_id?, tecnico_nuevo_id? | FK ticket, FK autor, CHECK(tipo ∈ enum) |

**Secuencia:** `ticket_codigo_seq` (el código se arma como `TCK-` + año + `-` + `lpad(nextval, 6, '0')`).

**Índices:** `tickets(estado_id)`, `tickets(tecnico_id)`, `tickets(solicitante_id)`, `tickets(prioridad_id)`, `tickets(categoria_id)`, `tickets(creado_en DESC)`, `bitacora(ticket_id, creado_en, id)`.

**Endurecimiento de bitácora (recomendado):** trigger que rechace `UPDATE`/`DELETE` sobre `bitacora`, de modo que el historial sea inmutable incluso ante acceso directo a BD.

### 5.2 Migraciones Flyway

| Script | Contenido |
|--------|-----------|
| `V1__esquema.sql` | Tablas, FKs, índices, secuencia, checks |
| `V2__datos_referencia.sql` | Roles, permisos, rol_permiso, estados de sistema, transiciones + transicion_rol, prioridades y categorías por defecto |
| `V3__trigger_bitacora_inmutable.sql` | Trigger anti-update/delete en `bitacora` |
| `V4+` | Cambios incrementales (nunca editar un script ya aplicado) |

Prioridades por defecto (editables por el administrador): Crítica (respuesta 30 min / resolución 4 h), Alta (1 h / 8 h), Media (4 h / 24 h), Baja (8 h / 72 h).
Categorías por defecto: Hardware, Software, Red, Accesos y cuentas, Otros.

**Usuario administrador inicial:** no va en SQL. Un `ApplicationRunner` lo crea al arrancar si no existe ningún administrador, leyendo `SIGET_ADMIN_EMAIL` y `SIGET_ADMIN_PASSWORD` del entorno (nunca credenciales en el repositorio).

---

## 6. Reglas de negocio por historia de usuario

Cada regla tiene un ID (`RN-…`) para referenciarla en pruebas y PRs.

### HU-001 — Autenticación y control de acceso

| ID | Regla |
|----|-------|
| RN-AUT-01 | Login con `email` + `password`. Éxito → token JWT con `sub` (userId), `rol`, `iat`, `exp` |
| RN-AUT-02 | Credenciales inválidas **o** usuario inactivo → 401 con mensaje genérico (no revelar cuál falló) |
| RN-AUT-03 | Contraseñas almacenadas con BCrypt; el hash nunca sale en ninguna respuesta ni log |
| RN-AUT-04 | Sin token, token inválido o vencido → 401 en JSON (`ApiError`), no página HTML |
| RN-AUT-05 | Token válido pero rol sin permiso → 403 en JSON |
| RN-AUT-06 | El filtro JWT verifica que el usuario siga **activo** en cada request (una baja bloquea el acceso de inmediato) |
| RN-AUT-07 | Sesión stateless; `GET /api/auth/me` devuelve usuario, rol y permisos para que el cliente construya su menú |
| RN-AUT-08 | Actualizar `ultimoLogin` en cada login exitoso |

**Aceptación:** CP-002 (sin token → 401), CP-012 (credenciales válidas 200 + token / inválidas 401), PM-01.

### HU-002 — Registro de ticket

| ID | Regla |
|----|-------|
| RN-REG-01 | Solo `SOLICITANTE` registra tickets (ver D-05) |
| RN-REG-02 | Obligatorios: `titulo` (5–150), `descripcion` (10–4000), `categoriaId`, `prioridadId`. Categoría y prioridad deben existir y estar **activas** |
| RN-REG-03 | El servidor genera el `codigo` correlativo único (`TCK-AAAA-NNNNNN`) |
| RN-REG-04 | Estado inicial = el estado con `esInicial=true` (`NUEVO`); sin técnico asignado |
| RN-REG-05 | Se calculan `limiteRespuesta` y `limiteResolucion` desde la prioridad elegida |
| RN-REG-06 | `solicitante` = usuario autenticado (nunca viene en el body) |
| RN-REG-07 | Se crea una entrada de bitácora `REGISTRO` en la **misma transacción** |
| RN-REG-08 | El body no admite campos no declarados (`estado`, `codigo`, `tecnicoId`, fechas…) → 400 |

**Aceptación:** CP-006 (persiste con código único y estado `NUEVO`), CP-003 (contraparte de validación en el backend: 400 con errores por campo), PM-02.

### HU-003 — Listado de tickets con filtros

| ID | Regla |
|----|-------|
| RN-LIS-01 | **Alcance por rol:** `SOLICITANTE` solo ve los suyos · `TECNICO` solo los asignados a él · `COORDINADOR`/`ADMINISTRADOR` ven todos. Se impone en el caso de uso, no en el cliente |
| RN-LIS-02 | Filtros combinables con AND: `estado`, `prioridadId`, `categoriaId`, `tecnicoId`, `desde`, `hasta`, `q` (código o título), `sinAsignar`, `vencido` |
| RN-LIS-03 | `desde`/`hasta` son fechas inclusivas sobre `creadoEn`, evaluadas en la zona `America/Lima` |
| RN-LIS-04 | `tecnicoId` y `solicitanteId` como filtro solo aplican a `COORDINADOR`/`ADMINISTRADOR`; para otros roles se ignora o se fuerza al propio usuario |
| RN-LIS-05 | Respuesta siempre paginada (HU-012); orden por defecto `creadoEn desc` |

**Aceptación:** CP-013 (solicitante consulta ticket ajeno → 403), CP-014 (filtros + paginación + orden), PM-07.

### HU-004 — Detalle de ticket

| ID | Regla |
|----|-------|
| RN-DET-01 | Ticket inexistente → 404. Existe pero fuera del alcance del rol → **403** |
| RN-DET-02 | Incluye datos completos, estado de SLA calculado y bitácora en orden cronológico ascendente (desempate por `id`) con autor, fecha y hora |
| RN-DET-03 | Incluye `accionesPermitidas` calculadas en servidor (`puedeAsignar`, `puedeCambiarEstado`, `puedeComentar`, `puedeReabrir`, `transicionesPermitidas[]`) para que el cliente no duplique reglas |

**Aceptación:** CP-017 (historial cronológico), PM-05.

### HU-005 — Asignación de ticket

| ID | Regla |
|----|-------|
| RN-ASG-01 | Solo `COORDINADOR` y `ADMINISTRADOR` asignan/reasignan |
| RN-ASG-02 | El destino debe ser un usuario **activo** con rol `TECNICO` |
| RN-ASG-03 | No se asigna un ticket `CERRADO` |
| RN-ASG-04 | Asignar al técnico que ya lo tiene → 409 (`ASIGNACION_INVALIDA`) |
| RN-ASG-05 | Se actualiza `tecnicoAsignado` y `fechaAsignacion` y se registra en bitácora `ASIGNACION` (o `REASIGNACION` si había técnico) con técnico anterior/nuevo, actor y fecha |
| RN-ASG-06 | La asignación **no** cambia el estado ni cuenta como primera respuesta |

**Aceptación:** CP-007 (queda responsable + fecha en bitácora; rol sin permiso rechazado), PM-03.

### HU-006 — Cambio de estado con reglas de transición

| ID | Regla |
|----|-------|
| RN-EST-01 | La transición debe existir en la matriz (§4.2); si no → **409** `TRANSICION_NO_PERMITIDA` y el estado **no cambia** |
| RN-EST-02 | El rol del actor debe estar en los roles permitidos de esa transición; el `TECNICO` solo opera sobre tickets **asignados a él** |
| RN-EST-03 | Pasar de `NUEVO` a cualquier otro estado exige técnico asignado (D-07) |
| RN-EST-04 | `REABIERTO` no se alcanza por este endpoint (solo vía `/reapertura`); `NUEVO` no es destino válido |
| RN-EST-05 | `comentario` obligatorio al pasar a `EN_ESPERA_TERCEROS` (motivo) y `RESUELTO` (solución aplicada) (D-08) |
| RN-EST-06 | Efectos: fijar `fechaPrimeraRespuesta` si era nula y se sale de `NUEVO`; fijar `fechaResolucion` al entrar a `RESUELTO`; fijar `fechaCierre` al entrar a `CERRADO`; contabilizar pausa SLA |
| RN-EST-07 | Cada cambio genera bitácora `CAMBIO_ESTADO` con estado anterior → nuevo, actor, fecha y comentario |
| RN-EST-08 | Cambio concurrente sobre el mismo ticket → 409 `CONFLICTO_CONCURRENCIA` (bloqueo optimista) |

**Aceptación:** CP-001 (Cerrado→En atención bloqueado, excepción controlada), CP-005 (Nuevo→En análisis registra bitácora), CP-015 (endpoint responde 409 y estado intacto), PM-04.

### HU-007 — Bitácora de avances y comentarios

| ID | Regla |
|----|-------|
| RN-BIT-01 | Pueden registrar: `TECNICO` asignado, `COORDINADOR`, `ADMINISTRADOR`. `SOLICITANTE` solo lee (D-09) |
| RN-BIT-02 | `comentario` obligatorio, no vacío, máx. 4000; `tipo` ∈ {`COMENTARIO`, `AVANCE`} |
| RN-BIT-03 | Autor y fecha/hora los fija el servidor (nunca el cliente) |
| RN-BIT-04 | **Append-only:** no existen endpoints de edición/borrado; la BD lo refuerza con trigger |
| RN-BIT-05 | No se puede comentar un ticket `CERRADO` (409); para continuar debe reabrirse |
| RN-BIT-06 | El primer comentario/avance del equipo sobre un ticket sin primera respuesta la registra (RN-EST-06 / §4.3) |
| RN-BIT-07 | Listado cronológico ascendente |

**Aceptación:** CP-009 (se guarda con autor/fecha sin alterar previos), PM-05.

### HU-008 — Gestión de catálogos

| ID | Regla |
|----|-------|
| RN-CAT-01 | Lectura: cualquier usuario autenticado (el formulario de ticket la necesita). Escritura: solo `ADMINISTRADOR` |
| RN-CAT-02 | Nombres únicos sin distinguir mayúsculas → 409 si se repite |
| RN-CAT-03 | `DELETE` = baja lógica (`activo=false`), idempotente. Un registro inactivo no se ofrece para tickets nuevos pero los tickets existentes lo conservan |
| RN-CAT-04 | `Prioridad`: tiempos > 0 y `resolución ≥ respuesta`. Editarla no altera tickets existentes (snapshot) |
| RN-CAT-05 | `Estado`: los `esSistema=true` no se eliminan ni cambian de `codigo`; solo se editan atributos de presentación (nombre, color, orden). Crear estados personalizados requiere definir sus transiciones (D-10) |
| RN-CAT-06 | `GET` admite `soloActivos=true` |

**Aceptación:** CP-018 (categoría creada aparece al registrar ticket), PM-08.

### HU-009 — Reportes e indicadores

Ver [§10](#10-reportes-e-indicadores). Acceso: `COORDINADOR` y `ADMINISTRADOR`.
**Aceptación:** CP-010 (cálculos de tiempos/SLA), CP-019 (totales y porcentajes consistentes con los datos).

### HU-010 — Reapertura de ticket

| ID | Regla |
|----|-------|
| RN-REA-01 | Solo el `SOLICITANTE` **dueño** del ticket reabre |
| RN-REA-02 | Estados elegibles: `RESUELTO` y `CERRADO` (cubre «cerrado sin haber sido resuelto»), dentro de una ventana configurable `siget.tickets.dias-reapertura` (por defecto 7 días desde `fechaResolucion`/`fechaCierre`) (D-04) |
| RN-REA-03 | `motivo` obligatorio (10–2000) |
| RN-REA-04 | Resultado: estado `REABIERTO`, `cantidadReaperturas + 1`, `fechaCierre = null`; se conserva el técnico asignado |
| RN-REA-05 | Bitácora `REAPERTURA` con el motivo, actor y fecha |
| RN-REA-06 | Estado no elegible, fuera de ventana o no dueño → 409 `REAPERTURA_NO_PERMITIDA` (no dueño: 403) |

**Aceptación:** CP-008 (elegible → Reabierto con bitácora; no elegible → excepción controlada), PM-06.

### HU-011 — Gestión de usuarios y roles

| ID | Regla |
|----|-------|
| RN-USU-01 | Solo `ADMINISTRADOR` gestiona usuarios (los usuarios los crea el administrador; no hay autoregistro) |
| RN-USU-02 | Email con formato válido, normalizado a minúsculas y **único** → 409 `EMAIL_DUPLICADO` (CP-011) |
| RN-USU-03 | Contraseña inicial: mín. 8 caracteres con letra y número; se guarda con BCrypt; nunca se devuelve |
| RN-USU-04 | Cada usuario tiene exactamente **un** rol, existente |
| RN-USU-05 | Baja = `activo=false`; un usuario inactivo no puede iniciar sesión (RN-AUT-02/06) |
| RN-USU-06 | No se puede desactivarse a sí mismo ni al último administrador activo |
| RN-USU-07 | No se puede desactivar ni quitar el rol `TECNICO` a quien tenga tickets abiertos asignados → 409 `USUARIO_CON_TICKETS_ABIERTOS` (reasignar primero) |
| RN-USU-08 | `GET /api/usuarios/tecnicos` lista técnicos activos para el combo de asignación (accesible a `COORDINADOR`) |

**Aceptación:** CP-011, PM-08.

### HU-012 — Paginación y ordenamiento

| ID | Regla |
|----|-------|
| RN-PAG-01 | Parámetros: `page` (base 0, def. 0), `size` (def. 10, **máx. 100**), `sort=campo,asc\|desc` |
| RN-PAG-02 | Lista blanca de campos ordenables por recurso (tickets: `codigo`, `creadoEn`, `prioridad`, `estado`, `tecnico`, `limiteResolucion`); otro campo → 400 (evita inyección de ordenamiento) |
| RN-PAG-03 | Los filtros se aplican **antes** de paginar; `totalElements` refleja el total filtrado |
| RN-PAG-04 | Respuesta uniforme `{ content, page, size, totalElements, totalPages, sort }` |

**Aceptación:** CP-014, PM-07.

---

## 7. Contrato de la API REST

Base: `/api` · JSON UTF-8 · Autenticación `Authorization: Bearer <jwt>` salvo el login.

### 7.1 Endpoints

| HU | Método | Ruta | Roles | Éxito | Errores |
|----|--------|------|-------|-------|---------|
| 001 | POST | `/api/auth/login` | Público | 200 | 400, 401 |
| 001 | GET | `/api/auth/me` | Autenticado | 200 | 401 |
| 002 | POST | `/api/tickets` | SOLICITANTE | 201 + `Location` | 400, 401, 403, 409 |
| 003/012 | GET | `/api/tickets` | Autenticado (alcance por rol) | 200 paginado | 400, 401 |
| 004 | GET | `/api/tickets/{id}` | Según alcance | 200 | 401, 403, 404 |
| 005 | PUT | `/api/tickets/{id}/asignacion` | COORDINADOR, ADMIN | 200 | 400, 401, 403, 404, 409 |
| 006 | PATCH | `/api/tickets/{id}/estado` | TECNICO (asignado), COORDINADOR, ADMIN | 200 | 400, 401, 403, 404, 409 |
| 006 | GET | `/api/tickets/{id}/transiciones` | Según alcance | 200 | 401, 403, 404 |
| 007 | GET | `/api/tickets/{id}/bitacora` | Según alcance | 200 | 401, 403, 404 |
| 007 | POST | `/api/tickets/{id}/bitacora` | TECNICO (asignado), COORDINADOR, ADMIN | 201 | 400, 401, 403, 404, 409 |
| 010 | POST | `/api/tickets/{id}/reapertura` | SOLICITANTE (dueño) | 200 | 400, 401, 403, 404, 409 |
| 008 | GET | `/api/categorias` · `/api/prioridades` · `/api/estados` | Autenticado | 200 | 401 |
| 008 | GET | `/api/{catalogo}/{id}` | Autenticado | 200 | 401, 404 |
| 008 | POST | `/api/{catalogo}` | ADMIN | 201 | 400, 401, 403, 409 |
| 008 | PUT | `/api/{catalogo}/{id}` | ADMIN | 200 | 400, 401, 403, 404, 409 |
| 008 | DELETE | `/api/{catalogo}/{id}` | ADMIN | 204 (baja lógica) | 401, 403, 404, 409 |
| 011 | GET | `/api/usuarios` (filtros `rol`, `activo`, `q`; paginado) | ADMIN | 200 | 401, 403 |
| 011 | GET | `/api/usuarios/{id}` | ADMIN | 200 | 401, 403, 404 |
| 011 | POST | `/api/usuarios` | ADMIN | 201 | 400, 401, 403, 409 |
| 011 | PUT | `/api/usuarios/{id}` | ADMIN | 200 | 400, 401, 403, 404, 409 |
| 011 | DELETE | `/api/usuarios/{id}` | ADMIN | 204 (baja lógica) | 401, 403, 404, 409 |
| 011 | GET | `/api/usuarios/tecnicos` | COORDINADOR, ADMIN | 200 | 401, 403 |
| 011 | GET | `/api/roles` | ADMIN | 200 | 401, 403 |
| 009 | GET | `/api/reportes/indicadores?desde&hasta` | COORDINADOR, ADMIN | 200 | 400, 401, 403 |

Endpoints auxiliares (`/auth/me`, `/tickets/{id}/transiciones`, `/usuarios/tecnicos`, `/roles`) no están en el enunciado pero son necesarios para que el cliente no duplique reglas de negocio.

### 7.2 Ejemplos de payloads

**Login — request / response**
```json
{ "email": "ana.torres@empresa.com", "password": "********" }
```
```json
{
  "accessToken": "eyJhbGciOi...",
  "tokenType": "Bearer",
  "expiresIn": 3600,
  "usuario": {
    "id": 7, "nombreCompleto": "Ana Torres", "email": "ana.torres@empresa.com",
    "rol": "COORDINADOR", "permisos": ["TICKET_VER_TODOS", "TICKET_ASIGNAR", "REPORTE_VER"]
  }
}
```

**Registrar ticket — request**
```json
{
  "titulo": "No puedo ingresar a la VPN",
  "descripcion": "Desde ayer la VPN corporativa rechaza mis credenciales.",
  "categoriaId": 3,
  "prioridadId": 2
}
```

**Ticket — response (resumen en listado)**
```json
{
  "id": 124, "codigo": "TCK-2026-000124", "titulo": "No puedo ingresar a la VPN",
  "categoria": { "id": 3, "nombre": "Red" },
  "prioridad": { "id": 2, "nombre": "Alta", "nivel": 2 },
  "estado": { "codigo": "NUEVO", "nombre": "Nuevo", "color": "#6B7280" },
  "solicitante": { "id": 15, "nombre": "Luis Pérez" },
  "tecnico": null,
  "creadoEn": "2026-12-11T14:05:00Z",
  "limiteRespuesta": "2026-12-11T15:05:00Z",
  "limiteResolucion": "2026-12-11T22:05:00Z",
  "vencido": false
}
```

**Detalle — campos adicionales**
```json
{
  "descripcion": "…",
  "fechaAsignacion": null, "fechaPrimeraRespuesta": null,
  "fechaResolucion": null, "fechaCierre": null,
  "cantidadReaperturas": 0,
  "sla": { "respuestaCumplida": null, "resolucionCumplida": null, "respuestaVencida": false, "resolucionVencida": false },
  "accionesPermitidas": {
    "puedeAsignar": true, "puedeCambiarEstado": true, "puedeComentar": true, "puedeReabrir": false,
    "transicionesPermitidas": ["EN_ANALISIS"]
  },
  "bitacora": [
    { "id": 301, "tipo": "REGISTRO", "autor": { "id": 15, "nombre": "Luis Pérez" },
      "creadoEn": "2026-12-11T14:05:00Z", "comentario": null }
  ],
  "version": 0
}
```

**Asignar — `PUT /tickets/{id}/asignacion`**
```json
{ "tecnicoId": 9 }
```

**Cambiar estado — `PATCH /tickets/{id}/estado`**
```json
{ "estado": "RESUELTO", "comentario": "Se restableció el perfil VPN y se validó con el usuario." }
```

**Comentario — `POST /tickets/{id}/bitacora`**
```json
{ "tipo": "AVANCE", "comentario": "Se revisó el log del concentrador VPN; credencial bloqueada por intentos fallidos." }
```

**Reapertura — `POST /tickets/{id}/reapertura`**
```json
{ "motivo": "El problema reapareció al reiniciar el equipo." }
```

### 7.3 Paginación (respuesta)
```json
{
  "content": [ … ],
  "page": 0, "size": 10, "totalElements": 57, "totalPages": 6,
  "sort": "creadoEn,desc"
}
```

---

## 8. Seguridad

### 8.1 JWT
- HS256, secreto desde variable de entorno (`SIGET_JWT_SECRET`, ≥ 32 bytes), expiración configurable (`siget.seguridad.jwt.expiracion-min`, por defecto 60).
- `JwtAuthenticationFilter`: extrae y valida el token, carga el usuario, verifica `activo`, puebla el `SecurityContext`.
- `RestAuthenticationEntryPoint` (401) y `RestAccessDeniedHandler` (403) devuelven `ApiError` en JSON.
- `SessionCreationPolicy.STATELESS`, CSRF deshabilitado (API sin cookies).

### 8.2 Autorización en dos niveles

1. **Por rol (grueso):** `@PreAuthorize("hasRole('ADMINISTRADOR')")` o reglas en `SecurityFilterChain` por ruta.
2. **Por recurso (fino):** `PoliticaAccesoTicket` (dominio) decide en el caso de uso si el actor puede ver/operar un ticket concreto (dueño, técnico asignado, rol global). Así la regla es testeable sin Spring.

### 8.3 Matriz rol × capacidad

| Capacidad | SOLICITANTE | TECNICO | COORDINADOR | ADMINISTRADOR |
|-----------|:-----------:|:-------:|:-----------:|:-------------:|
| Registrar ticket | ✔ | – | – | – |
| Ver tickets | propios | asignados | todos | todos |
| Asignar / reasignar | – | – | ✔ | ✔ |
| Cambiar estado | – | asignados | ✔ | ✔ |
| Registrar bitácora | – | asignados | ✔ | ✔ |
| Leer bitácora | ✔ (propios) | ✔ (asignados) | ✔ | ✔ |
| Reabrir | ✔ (propios) | – | – | – |
| Ver indicadores | – | – | ✔ | ✔ |
| Gestionar catálogos | lectura | lectura | lectura | ✔ |
| Gestionar usuarios | – | – | – | ✔ |

Permisos granulares (tabla `permisos`): `TICKET_CREAR`, `TICKET_VER_PROPIOS`, `TICKET_VER_ASIGNADOS`, `TICKET_VER_TODOS`, `TICKET_ASIGNAR`, `TICKET_CAMBIAR_ESTADO`, `TICKET_REABRIR`, `BITACORA_ESCRIBIR`, `BITACORA_VER`, `CATALOGO_ADMIN`, `USUARIO_ADMIN`, `REPORTE_VER`.

### 8.4 Otras medidas
- **CORS:** solo el origen del frontend (`siget.cors.origen-permitido`), métodos `GET, POST, PUT, PATCH, DELETE`, header `Authorization`.
- `FAIL_ON_UNKNOWN_PROPERTIES=true` (rechaza campos no declarados).
- Nunca registrar contraseñas, tokens ni hashes; los logs usan IDs, no datos personales.
- Respuestas 5xx sin stack trace ni mensajes de excepción internos.
- Endurecimiento opcional: bloqueo temporal tras N logins fallidos, rate limiting en `/auth/login`.
- Swagger UI y `/actuator/*` (salvo `health`) deshabilitados o protegidos fuera de `dev`.

---

## 9. Manejo de errores

### 9.1 Formato único
```json
{
  "timestamp": "2026-12-11T14:10:22Z",
  "status": 409,
  "code": "TRANSICION_NO_PERMITIDA",
  "message": "No se puede pasar el ticket de Cerrado a En atención.",
  "path": "/api/tickets/124/estado",
  "errors": []
}
```
`errors` se llena solo en 400: `[{ "campo": "titulo", "mensaje": "debe tener entre 5 y 150 caracteres" }]`.

### 9.2 Mapeo excepción → HTTP

| Excepción | HTTP | `code` |
|-----------|:----:|--------|
| `MethodArgumentNotValidException`, JSON malformado, parámetro inválido, campo de orden no permitido | 400 | `VALIDACION_FALLIDA` |
| Credenciales inválidas | 401 | `CREDENCIALES_INVALIDAS` |
| Token ausente/inválido/vencido | 401 | `TOKEN_INVALIDO` |
| Rol o recurso no permitido | 403 | `ACCESO_DENEGADO` |
| Recurso inexistente | 404 | `RECURSO_NO_ENCONTRADO` |
| `TransicionNoPermitidaException` | 409 | `TRANSICION_NO_PERMITIDA` |
| `ReaperturaNoPermitidaException` | 409 | `REAPERTURA_NO_PERMITIDA` |
| `AsignacionInvalidaException` | 409 | `ASIGNACION_INVALIDA` |
| Email repetido | 409 | `EMAIL_DUPLICADO` |
| Nombre de catálogo repetido | 409 | `CATALOGO_DUPLICADO` |
| Baja de usuario con tickets abiertos | 409 | `USUARIO_CON_TICKETS_ABIERTOS` |
| `ObjectOptimisticLockingFailureException` | 409 | `CONFLICTO_CONCURRENCIA` |
| Cualquier otra | 500 | `ERROR_INTERNO` |

Regla: las violaciones de regla de negocio son **409**; los datos mal formados son **400**. La tabla coincide con el manejo de códigos definido para el frontend.

---

## 10. Reportes e indicadores

`GET /api/reportes/indicadores?desde=2026-12-01&hasta=2026-12-31` (ambos opcionales; sin rango = todo el histórico; filtra por `creadoEn`).

### 10.1 Indicadores

| Indicador | Definición |
|-----------|-----------|
| Total de tickets | Conteo de tickets en el rango |
| Por estado / prioridad / técnico | Conteo agrupado (técnico incluye abiertos vs. total); `sinAsignar` aparte |
| Tiempo promedio de primera respuesta | `AVG(fechaPrimeraRespuesta − creadoEn)` sobre tickets con primera respuesta |
| Tiempo promedio de resolución | `AVG(fechaResolucion − creadoEn − tiempoPausado)` sobre tickets resueltos/cerrados |
| % cumplimiento SLA (respuesta y resolución) | `cumplidos ÷ evaluados × 100` |
| % vencimiento SLA | `vencidos ÷ evaluados × 100` (= 100 − cumplimiento) |

**Evaluado** = ticket con evento medido (respondido/resuelto) **o** abierto cuyo límite ya pasó. Los abiertos aún dentro de plazo no se evalúan. Si no hay evaluados, los promedios y porcentajes se devuelven en `null` (no `0`).

### 10.2 Respuesta
```json
{
  "periodo": { "desde": "2026-12-01", "hasta": "2026-12-31" },
  "totalTickets": 120,
  "sinAsignar": 4,
  "porEstado":    [ { "codigo": "NUEVO", "nombre": "Nuevo", "total": 10 } ],
  "porPrioridad": [ { "id": 1, "nombre": "Crítica", "total": 8 } ],
  "porTecnico":   [ { "tecnicoId": 9, "nombre": "Carlos Rojas", "total": 14, "abiertos": 6 } ],
  "tiempoPromedioPrimeraRespuestaMin": 42.5,
  "tiempoPromedioResolucionMin": 380.2,
  "sla": {
    "respuesta":  { "evaluados": 100, "cumplidos": 92, "vencidos": 8,  "porcentajeCumplimiento": 92.0, "porcentajeVencimiento": 8.0 },
    "resolucion": { "evaluados": 80,  "cumplidos": 70, "vencidos": 10, "porcentajeCumplimiento": 87.5, "porcentajeVencimiento": 12.5 }
  }
}
```

### 10.3 Implementación
- Agregaciones en la BD (JPQL/SQL nativo) detrás del puerto `IndicadoresRepository`; no cargar entidades para contarlas.
- La definición de «cumplido/vencido» debe ser **la misma** que `CalculadoraSla`: documentar la fórmula en un solo lugar y probar que consulta SQL y servicio de dominio coinciden sobre los mismos datos (prueba de consistencia, CP-010/CP-019).
- Validar `desde ≤ hasta` (400 si no).

---

## 11. Estrategia de pruebas y calidad

### 11.1 Pirámide

| Nivel | Herramienta | Qué prueba | Sufijo |
|-------|-------------|-----------|--------|
| Unitaria de dominio | JUnit 5 + AssertJ | `Ticket`, `FlujoEstados`, `CalculadoraSla`, `PoliticaAccesoTicket`, VOs | `*Test` |
| Unitaria de caso de uso | JUnit + Mockito | Orquestación, permisos, bitácora, errores | `*Test` |
| Slice web | `@WebMvcTest` + `spring-security-test` | Validaciones, códigos HTTP, serialización, 401/403 | `*WebTest` |
| Persistencia | `@DataJpaTest` + Testcontainers PostgreSQL | Consultas dinámicas, unicidad, secuencia, trigger de bitácora, migraciones Flyway | `*IT` |
| Integración completa | `@SpringBootTest` + Testcontainers | Flujo extremo a extremo por rol | `*IT` |
| Arquitectura | ArchUnit | Regla de dependencia (§3.3) | `ArquitecturaTest` |
| API manual / contrato | Postman (+ Newman en CI) | Colección por módulo con assertions de status y JSON | – |

Pruebas deterministas: `Clock.fixed(...)`; datos de prueba con *builders*; BD aislada por test (rollback o contenedor reusado).

### 11.2 Trazabilidad con escenarios del enunciado (backend)

| Escenario | HU | Prueba principal |
|-----------|----|------------------|
| CP-001 Cerrado → En atención | 006 | `FlujoEstadosTest`, `CambiarEstadoTicketUseCaseTest` (excepción controlada) |
| CP-002 Listado sin token | 001 | `SeguridadIT` / Postman → 401 JSON |
| CP-004 Cobertura y calidad | – | JaCoCo `verify` + Quality Gate SonarQube |
| CP-005 Nuevo → En análisis | 006 | Caso de uso: actualiza estado + bitácora |
| CP-006 Registro válido | 002 | Caso de uso + `TicketRepositoryIT` (código único, estado NUEVO) |
| CP-007 Asignación | 005 | Caso de uso (responsable, fecha, bitácora; rol sin permiso rechazado) |
| CP-008 Reapertura elegible/no elegible | 010 | `ReabrirTicketUseCaseTest` |
| CP-009 Comentario | 007 | Caso de uso (autor/fecha; no altera previos) |
| CP-010 Cálculo de SLA | 009 | `CalculadoraSlaTest` (tablas de casos, incluye pausa) |
| CP-011 Email duplicado | 011 | Caso de uso + `UsuarioIT` (409) |
| CP-012 Login válido/inválido | 001 | `AuthIT` (200 + token / 401) |
| CP-013 Ticket de otro usuario | 003 | `TicketAccesoIT` (403) |
| CP-014 Filtros + paginación + orden | 003/012 | `TicketFiltrosIT` |
| CP-015 Estado no permitido por endpoint | 006 | `TicketEstadoIT` (409 y estado intacto) |
| CP-019 Indicadores | 009 | `IndicadoresIT` + prueba de consistencia con `CalculadoraSla` |

(CP-003, CP-016, CP-017, CP-018 son del frontend; el backend las respalda con la validación 400 y los contratos anteriores.)

### 11.3 Casos mínimos por regla crítica
- **Transiciones:** una prueba por cada fila válida de la matriz y una por cada familia de inválidas (a mismo estado, saltos, desde final, a `REABIERTO` por `/estado`).
- **Seguridad por recurso:** solicitante ajeno, técnico no asignado, rol sin permiso, token vencido, usuario desactivado con token vigente.
- **Concurrencia:** dos cambios de estado simultáneos → uno 409.
- **SLA:** dentro de plazo, fuera de plazo, con pausa, con reapertura, sin datos.

### 11.4 Cobertura y calidad
- **JaCoCo:** regla `BUNDLE` con `LINE COVEREDRATIO ≥ 0.95`; `mvn verify` falla si no se cumple. Dominio y aplicación objetivo ~100 %.
- Exclusiones **documentadas y solo de código sin lógica:** `**/config/**`, `**/dto/**`, `**/*Request`, `**/*Response`, `**/persistence/entity/**`, `**/*MapperImpl*`, `SigetApplication`.
- **SonarQube** (`sonar-maven-plugin`): Quality Gate aprobado, 0 bugs, 0 vulnerabilidades, Security Hotspots 100 % revisados, duplicación < 3 %, sin code smells críticos/bloqueantes. Ruta de reporte: `target/site/jacoco/jacoco.xml`.
- **Postman:** colección y environment versionados en `/postman`; ejecutada con Newman en CI como prueba de humo.

### 11.5 Registro de resultados
Mantener un `docs/resultados-pruebas.md` (o equivalente) actualizado por sprint con: pruebas ejecutadas/aprobadas, % de cobertura por módulo, resultado de Sonar y defectos encontrados/corregidos. Fórmula de aceptación: `aprobadas ÷ ejecutadas × 100 ≥ 95 %`.

---

## 12. Configuración, Docker y CI

### 12.1 Propiedades principales (`application.yml`, valores sensibles por entorno)

```yaml
spring:
  datasource:
    url: ${SIGET_DB_URL:jdbc:postgresql://localhost:5432/siget}
    username: ${SIGET_DB_USER}
    password: ${SIGET_DB_PASSWORD}
  jpa:
    hibernate.ddl-auto: validate
    open-in-view: false
  flyway.enabled: true
  jackson:
    deserialization.fail-on-unknown-properties: true

siget:
  zona-horaria: America/Lima
  seguridad.jwt:
    secreto: ${SIGET_JWT_SECRET}
    expiracion-min: 60
  cors.origen-permitido: ${SIGET_CORS_ORIGIN:http://localhost:4200}
  tickets:
    dias-reapertura: 7
    pausa-sla-habilitada: true
  admin-inicial:
    email: ${SIGET_ADMIN_EMAIL:}
    password: ${SIGET_ADMIN_PASSWORD:}
```
Perfiles: `dev` (Swagger UI, logs detallados, datos demo), `test`, `prod` (sin Swagger, logs sobrios).

### 12.2 Docker

- **Dockerfile multi-stage:** etapa `maven:3-eclipse-temurin-21` para compilar → etapa `eclipse-temurin:21-jre` con usuario no root, `EXPOSE 8080`, `HEALTHCHECK` contra `/actuator/health`.
- **docker-compose.yml:** `postgres:16` (volumen persistente, healthcheck) + `backend` (`depends_on: condition: service_healthy`, variables de entorno desde `.env`, que **no** se versiona; se entrega `.env.example`).
- Puerto 8080 del backend; el frontend se añade como servicio aparte cuando corresponda.

### 12.3 CI (ej. GitHub Actions)
1. `mvn -B verify` (unitarias + integración con Testcontainers + JaCoCo con umbral 95 %).
2. Análisis SonarQube y verificación del Quality Gate.
3. Build de imagen Docker.
4. (Opcional) levantar compose y ejecutar la colección Postman con Newman.

Todo PR debe pasar CI antes del merge.

### 12.4 Observabilidad mínima
Actuator `health` e `info`; logging estructurado con `correlationId` por request (filtro + MDC); log a nivel INFO de eventos de negocio relevantes (asignación, cambio de estado, reapertura) con IDs.

---

## 13. Plan de implementación por fases

Orden pensado por **dependencias técnicas** (no solo por prioridad): la bitácora y el agregado `Ticket` son base de HU-002, 005, 006, 007 y 010; los catálogos solo-lectura se necesitan desde HU-002 aunque el CRUD llegue en HU-008. Alineado a los 3 sprints del cronograma.

### Fase 0 — Fundación (semana 1)

- [ ] Proyecto Maven + Spring Boot 3 / Java 21; estructura de paquetes de §3.2 (por capas).
- [ ] `shared`: `ApiError`, `GlobalExceptionHandler`, `ClockConfig`, `PaginaSolicitud/Resultado`.
- [ ] Flyway `V1__esquema.sql` + `V2__datos_referencia.sql` (roles, permisos, estados, transiciones, prioridades, categorías).
- [ ] `docker-compose` con PostgreSQL; perfiles `dev`/`test`.
- [ ] Testcontainers base + `ArquitecturaTest` (ArchUnit) corriendo en CI.
- [ ] JaCoCo (umbral) + Sonar configurados; pipeline CI inicial.
- [ ] OpenAPI en `dev`; colección Postman vacía por módulo.
- **Entregable:** `mvn verify` verde con la app arrancando contra PostgreSQL.

### Fase 1 — Sprint 1 (semanas 1–2): HU-001, HU-011, HU-002

**HU-001 Autenticación**
- [ ] `Usuario`, `Rol`, `Permiso` (dominio) + persistencia.
- [ ] `IniciarSesion`, `ObtenerUsuarioActual`; puertos `TokenProvider`, `PasswordHasher`.
- [ ] `JwtTokenProvider`, `JwtAuthenticationFilter`, `SecurityConfig`, handlers 401/403 en JSON, CORS.
- [ ] `ApplicationRunner` de administrador inicial.
- [ ] Pruebas CP-002, CP-012, PM-01.

**HU-011 Usuarios y roles**
- [ ] CRUD de usuarios con RN-USU-01…08; `GET /usuarios/tecnicos`, `GET /roles`.
- [ ] Pruebas CP-011 y reglas de baja (último admin, tickets abiertos — esta última se completa en Fase 2).

**HU-002 Registro de ticket** (incluye base compartida)
- [ ] Catálogos `Categoria`/`Prioridad`/`Estado` en **solo lectura** (GET) + persistencia.
- [ ] `Ticket` (agregado), `CodigoTicket`, `GeneradorCodigoTicket` (secuencia), `EntradaBitacora` + `BitacoraRepository`.
- [ ] `RegistrarTicket` + `POST /api/tickets` (RN-REG-01…08).
- [ ] Pruebas CP-006, validaciones 400, PM-02.
- **Entregable Sprint 1:** login por rol, usuarios administrables y tickets registrables con bitácora inicial.

### Fase 2 — Sprint 2 (semanas 3–4): HU-007, HU-005, HU-006, HU-010, HU-003, HU-004

Orden recomendado dentro del sprint:

1. **HU-007 Bitácora:** `RegistradorBitacora` (servicio interno reutilizable), `POST/GET /bitacora`, trigger `V3` de inmutabilidad. Pruebas CP-009.
2. **HU-005 Asignación:** `AsignarTicket`, `PUT /asignacion`, validación de técnico activo. Pruebas CP-007.
3. **HU-006 Cambio de estado:** `FlujoEstados` (matriz desde BD), `CalculadoraSla` (primera respuesta, pausa), `CambiarEstadoTicket`, `PATCH /estado`, `GET /transiciones`, bloqueo optimista. Pruebas CP-001, CP-005, CP-015.
4. **HU-010 Reapertura:** `ReabrirTicket`, `POST /reapertura`, ventana configurable. Pruebas CP-008.
5. **HU-003 Listado:** `ListarTickets` con `Specification` dinámicas, alcance por rol, índices. Pruebas CP-013, CP-014.
6. **HU-004 Detalle:** `ObtenerDetalleTicket` con bitácora, SLA y `accionesPermitidas`. Pruebas CP-017 (contrato).
- [ ] Completar RN-USU-07 (bloqueo de baja con tickets abiertos) ahora que existe asignación.
- **Entregable Sprint 2:** ciclo de vida completo del ticket de punta a punta con trazabilidad.

### Fase 3 — Sprint 3 (semanas 5–6): HU-008, HU-009, HU-012 + cierre de calidad

- [ ] **HU-008:** CRUD completo de catálogos (POST/PUT/DELETE lógico) con RN-CAT-01…06. Pruebas CP-018.
- [ ] **HU-009:** `ObtenerIndicadores`, consultas agregadas, prueba de consistencia SQL ↔ `CalculadoraSla`. Pruebas CP-010, CP-019.
- [ ] **HU-012:** lista blanca de ordenamiento, tope de `size`, respuesta paginada uniforme también en `/usuarios`. Pruebas CP-014.
- [ ] Subir cobertura a ≥ 95 % global; cerrar hallazgos de Sonar.
- [ ] Colección Postman completa y ejecutada con Newman.
- [ ] Revisión de índices con `EXPLAIN` sobre listado e indicadores con datos de volumen.

### Fase 4 — Cierre y hardening (semana 6)

- [ ] Revisión de seguridad (matriz rol × endpoint, 401/403/404 consistentes, sin fugas en errores).
- [ ] `README` del backend: cómo levantar con Docker, variables de entorno, cómo correr pruebas/cobertura/Sonar.
- [ ] Registro de resultados de pruebas y defectos.
- [ ] Imagen Docker final + `docker-compose` verificado en limpio.
- [ ] Opcional si hay tiempo: bloqueo por intentos fallidos, cierre automático de `RESUELTO` tras N días (job programado), CRUD de transiciones.

---

## 14. Definition of Done

Una historia está **terminada** cuando:

- [ ] Cumple todos sus criterios de aceptación y reglas `RN-…` documentadas arriba.
- [ ] Endpoint documentado en OpenAPI y con request en la colección Postman.
- [ ] Pruebas unitarias (dominio + caso de uso) y de integración/API escritas y en verde.
- [ ] Cobertura de líneas del módulo ≥ 95 %.
- [ ] `ArquitecturaTest` verde (sin violar la regla de dependencia).
- [ ] Sonar: Quality Gate aprobado, sin bugs ni vulnerabilidades nuevas.
- [ ] Errores devueltos con el formato `ApiError` y el código HTTP correcto.
- [ ] Migración Flyway incluida si cambió el esquema.
- [ ] PR revisado por al menos otro integrante, CI verde.
- [ ] Avance registrado en el repositorio y evidencia de funcionamiento guardada.

---

## 15. Supuestos, ambigüedades y preguntas abiertas

Observaciones detectadas en el enunciado y cómo las resuelve este plan. **Conviene confirmarlas con el Product Owner** antes de implementar las reglas afectadas.

| ID | Tema | Ambigüedad / vacío | Decisión adoptada en este plan |
|----|------|--------------------|--------------------------------|
| D-01 | HU-012 | La descripción de la HU está copiada de HU-011 (usuarios) | Se implementa según su **título**: paginación y ordenamiento de listados |
| D-02 | Roles de administrador | El enunciado nombra «administrador» y «coordinador» sin delimitar | `ADMINISTRADOR` = superconjunto de `COORDINADOR` + gestión de catálogos/usuarios |
| D-03 | CP-002 | Aparece como «Unitaria» pero usa Postman y valida HTTP 401 | Se trata como **prueba de integración** |
| D-04 | HU-010 | Título dice «ticket resuelto», descripción dice «cerrado sin haber sido resuelto» | Se permite reabrir desde `RESUELTO` **y** `CERRADO`, con ventana de 7 días configurable |
| D-05 | Quién registra | Solo se menciona al solicitante | Solo `SOLICITANTE`. ¿Coordinador/técnico deben poder registrar a nombre de un usuario? |
| D-06 | Primera respuesta | No se define qué evento la marca | Primer cambio de estado desde `NUEVO` o primer comentario/avance del equipo; la asignación no cuenta |
| D-07 | Estado sin técnico | No se dice si un ticket `NUEVO` sin técnico puede avanzar | No avanza sin técnico asignado |
| D-08 | Comentario obligatorio | No especificado | Obligatorio al pasar a `EN_ESPERA_TERCEROS` y `RESUELTO` |
| D-09 | Quién comenta | La tabla de endpoints dice «Técnico»; HU-004 habla de «comentarios» visibles al solicitante | Escriben técnico asignado/coordinador/admin; el solicitante solo lee. ¿Debe poder responder? ¿Se necesitan notas internas no visibles al solicitante? |
| D-10 | Estados editables | HU-008 pide gestionar estados, pero son el flujo de negocio | Estados de sistema protegidos; solo se editan atributos de presentación. Estados nuevos requerirían CRUD de transiciones (fase opcional) |
| D-11 | SLA y pausa | No se menciona | `EN_ESPERA_TERCEROS` pausa el reloj de resolución (desactivable con `pausa-sla-habilitada=false`) |
| D-12 | Horario del SLA | No se menciona calendario laboral | Minutos corridos 24×7 en v1 |
| D-13 | Reapertura y SLA | No se define | No extiende el límite de resolución; incrementa contador |
| D-14 | Cancelar ticket | No existe estado/flujo de cancelación o duplicado | No se contempla; `NUEVO → CERRADO` bloqueado. ¿Se necesita? |
| D-15 | Cambio de prioridad | El problema lo cita como evento a registrar, pero no hay HU | Fuera de v1; el modelo de bitácora admite añadir `CAMBIO_PRIORIDAD` |
| D-16 | Visibilidad del técnico | ¿Debe ver tickets `NUEVO` sin asignar para autoasignarse? | No; solo ve los asignados a él (asigna el coordinador) |

---

## 16. Riesgos

| Riesgo | Prob. | Impacto | Mitigación |
|--------|:-----:|:-------:|------------|
| Umbral de cobertura 95 % difícil de sostener | Media | Alto | TDD en dominio/aplicación desde la Fase 1; exclusiones solo de código sin lógica; medir cobertura en cada PR |
| Reglas ambiguas generan retrabajo | Alta | Medio | Resolver §15 en la planificación del sprint; reglas centralizadas en dominio (un solo lugar que cambiar) |
| Modelo de dominio separado de JPA añade boilerplate | Media | Medio | mappers manuales por entidad; si el plazo aprieta, mantener la separacion solo en `tickets` y `usuarios` |
| Consultas de listado/indicadores lentas con volumen | Baja | Medio | Índices de §5.1, `Specification` sin N+1 (`@EntityGraph`/proyecciones), prueba con datos de volumen |
| Inconsistencia entre SQL de indicadores y `CalculadoraSla` | Media | Alto | Una sola definición de «cumplido/vencido» + prueba de consistencia |
| Fuga de información en errores o logs | Baja | Alto | Handler global único, revisión de logs, sin datos sensibles |
| Cambio concurrente de estado | Media | Medio | `@Version` + 409 + prueba de concurrencia |
| Dependencias entre historias bloquean a miembros del equipo | Media | Medio | Fase 0 con base compartida, orden de §13 y contratos de API acordados antes de implementar |
