-- =====================================================================
-- V1 - Esquema de SIGET (PLAN.md 5.1)
-- PostgreSQL 16. Todas las fechas son timestamptz (UTC).
-- =====================================================================

-- ---------------------------------------------------------------- roles
CREATE TABLE roles (
    id          BIGSERIAL PRIMARY KEY,
    codigo      VARCHAR(40)  NOT NULL,
    nombre      VARCHAR(120) NOT NULL,
    descripcion VARCHAR(400),
    CONSTRAINT uk_roles_codigo UNIQUE (codigo)
);

CREATE TABLE permisos (
    id          BIGSERIAL PRIMARY KEY,
    codigo      VARCHAR(60)  NOT NULL,
    descripcion VARCHAR(400),
    CONSTRAINT uk_permisos_codigo UNIQUE (codigo)
);

CREATE TABLE rol_permiso (
    rol_id     BIGINT NOT NULL REFERENCES roles (id) ON DELETE CASCADE,
    permiso_id BIGINT NOT NULL REFERENCES permisos (id) ON DELETE CASCADE,
    PRIMARY KEY (rol_id, permiso_id)
);

-- ------------------------------------------------------------- usuarios
CREATE TABLE usuarios (
    id            BIGSERIAL PRIMARY KEY,
    nombres       VARCHAR(120) NOT NULL,
    apellidos     VARCHAR(120) NOT NULL,
    email         VARCHAR(180) NOT NULL,
    password_hash VARCHAR(100) NOT NULL,
    rol_id        BIGINT      NOT NULL REFERENCES roles (id),
    activo        BOOLEAN     NOT NULL DEFAULT TRUE,
    creado_en     TIMESTAMPTZ NOT NULL DEFAULT now(),
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT now(),
    ultimo_login  TIMESTAMPTZ,
    CONSTRAINT uk_usuarios_email UNIQUE (email)
);

-- ------------------------------------------------------------ catalogos
CREATE TABLE categorias (
    id          BIGSERIAL PRIMARY KEY,
    nombre      VARCHAR(120) NOT NULL,
    descripcion VARCHAR(400),
    activo      BOOLEAN NOT NULL DEFAULT TRUE
);

-- Postgres no admite expresiones en una restriccion UNIQUE: se usa un indice.
CREATE UNIQUE INDEX uk_categorias_nombre ON categorias (lower(nombre));

CREATE TABLE prioridades (
    id                    BIGSERIAL PRIMARY KEY,
    nombre                VARCHAR(120)  NOT NULL,
    nivel                 INTEGER       NOT NULL,
    tiempo_respuesta_min  INTEGER       NOT NULL,
    tiempo_resolucion_min INTEGER       NOT NULL,
    descripcion           VARCHAR(400),
    activo                BOOLEAN       NOT NULL DEFAULT TRUE,
    CONSTRAINT uk_prioridades_nombre UNIQUE (nombre),
    CONSTRAINT uk_prioridades_nivel UNIQUE (nivel),
    CONSTRAINT ck_prioridades_respuesta CHECK (tiempo_respuesta_min > 0),
    CONSTRAINT ck_prioridades_resolucion CHECK (tiempo_resolucion_min >= tiempo_respuesta_min)
);

CREATE TABLE estados (
    id          BIGSERIAL PRIMARY KEY,
    codigo      VARCHAR(40)  NOT NULL,
    nombre      VARCHAR(120) NOT NULL,
    descripcion VARCHAR(400),
    color        VARCHAR(20),
    orden        INTEGER      NOT NULL,
    es_inicial   BOOLEAN     NOT NULL DEFAULT FALSE,
    es_final     BOOLEAN     NOT NULL DEFAULT FALSE,
    pausa_sla    BOOLEAN     NOT NULL DEFAULT FALSE,
    es_sistema   BOOLEAN     NOT NULL DEFAULT FALSE,
    activo       BOOLEAN     NOT NULL DEFAULT TRUE,
    CONSTRAINT uk_estados_codigo UNIQUE (codigo)
);

CREATE TABLE transiciones (
    id                BIGSERIAL PRIMARY KEY,
    estado_origen_id  BIGINT NOT NULL REFERENCES estados (id) ON DELETE CASCADE,
    estado_destino_id BIGINT NOT NULL REFERENCES estados (id) ON DELETE CASCADE,
    CONSTRAINT uk_transiciones UNIQUE (estado_origen_id, estado_destino_id),
    CONSTRAINT ck_transiciones_distintos CHECK (estado_origen_id <> estado_destino_id)
);

CREATE TABLE transicion_rol (
    transicion_id BIGINT NOT NULL REFERENCES transiciones (id) ON DELETE CASCADE,
    rol_id        BIGINT NOT NULL REFERENCES roles (id) ON DELETE CASCADE,
    PRIMARY KEY (transicion_id, rol_id)
);

-- -------------------------------------------------------------- tickets
CREATE SEQUENCE ticket_codigo_seq START 1;

CREATE TABLE tickets (
    id                   BIGSERIAL PRIMARY KEY,
    codigo               VARCHAR(20)   NOT NULL,
    titulo               VARCHAR(150)  NOT NULL,
    descripcion          VARCHAR(4000) NOT NULL,
    categoria_id         BIGINT        NOT NULL REFERENCES categorias (id),
    prioridad_id         BIGINT        NOT NULL REFERENCES prioridades (id),
    estado_id            BIGINT        NOT NULL REFERENCES estados (id),
    solicitante_id       BIGINT        NOT NULL REFERENCES usuarios (id),
    tecnico_id           BIGINT        REFERENCES usuarios (id),
    creado_en            TIMESTAMPTZ   NOT NULL,
    actualizado_en       TIMESTAMPTZ   NOT NULL,
    fecha_asignacion     TIMESTAMPTZ,
    fecha_primera_respuesta TIMESTAMPTZ,
    fecha_resolucion     TIMESTAMPTZ,
    fecha_cierre         TIMESTAMPTZ,
    limite_respuesta     TIMESTAMPTZ   NOT NULL,
    limite_resolucion    TIMESTAMPTZ   NOT NULL,
    pausa_desde          TIMESTAMPTZ,
    tiempo_pausado_seg   BIGINT        NOT NULL DEFAULT 0,
    cantidad_reaperturas INTEGER       NOT NULL DEFAULT 0,
    version              BIGINT        NOT NULL DEFAULT 0,
    CONSTRAINT uk_tickets_codigo UNIQUE (codigo)
);

CREATE INDEX ix_tickets_estado     ON tickets (estado_id);
CREATE INDEX ix_tickets_tecnico    ON tickets (tecnico_id);
CREATE INDEX ix_tickets_solicitante ON tickets (solicitante_id);
CREATE INDEX ix_tickets_prioridad  ON tickets (prioridad_id);
CREATE INDEX ix_tickets_categoria  ON tickets (categoria_id);
CREATE INDEX ix_tickets_creado     ON tickets (creado_en DESC);

-- ------------------------------------------------------------- bitacora
CREATE TABLE bitacora (
    id                  BIGSERIAL PRIMARY KEY,
    ticket_id           BIGINT        NOT NULL REFERENCES tickets (id) ON DELETE CASCADE,
    tipo                VARCHAR(30)   NOT NULL,
    autor_id            BIGINT        NOT NULL REFERENCES usuarios (id),
    creado_en           TIMESTAMPTZ   NOT NULL,
    comentario          VARCHAR(4000),
    estado_anterior_id  BIGINT        REFERENCES estados (id),
    estado_nuevo_id     BIGINT        REFERENCES estados (id),
    tecnico_anterior_id BIGINT        REFERENCES usuarios (id),
    tecnico_nuevo_id    BIGINT        REFERENCES usuarios (id),
    CONSTRAINT ck_bitacora_tipo CHECK (tipo IN (
        'REGISTRO', 'ASIGNACION', 'REASIGNACION', 'CAMBIO_ESTADO',
        'COMENTARIO', 'AVANCE', 'REAPERTURA'
    ))
);

CREATE INDEX ix_bitacora_ticket ON bitacora (ticket_id, creado_en, id);
