-- =====================================================================
-- V2 - Datos de referencia: roles, permisos, estados, transiciones,
--      prioridades y categorias por defecto (PLAN.md 5.2).
-- =====================================================================

-- --------------------------------------------------------------- roles
INSERT INTO roles (codigo, nombre, descripcion) VALUES
    ('SOLICITANTE',   'Solicitante',   'Registra tickets y consulta los suyos'),
    ('TECNICO',       'Tecnico',       'Atiende los tickets asignados y registra avances'),
    ('COORDINADOR',   'Coordinador',   'Asigna tickets y consulta el tablero de indicadores'),
    ('ADMINISTRADOR', 'Administrador', 'Gestiona catalogos y usuarios; ve todos los tickets');

-- ------------------------------------------------------------ permisos
INSERT INTO permisos (codigo, descripcion) VALUES
    ('TICKET_CREAR',            'Registrar tickets'),
    ('TICKET_VER_PROPIOS',      'Ver los tickets propios'),
    ('TICKET_VER_ASIGNADOS',    'Ver los tickets asignados'),
    ('TICKET_VER_TODOS',        'Ver todos los tickets'),
    ('TICKET_ASIGNAR',          'Asignar y reasignar tickets'),
    ('TICKET_CAMBIAR_ESTADO',   'Cambiar el estado de un ticket'),
    ('TICKET_REABRIR',          'Reabrir un ticket resuelto o cerrado'),
    ('BITACORA_ESCRIBIR',       'Registrar comentarios y avances'),
    ('BITACORA_VER',            'Leer la bitacora de un ticket'),
    ('CATALOGO_ADMIN',          'Administrar catalogos'),
    ('USUARIO_ADMIN',           'Administrar usuarios'),
    ('REPORTE_VER',             'Consultar los indicadores');

-- ---------------------------------------------------------- rol_permiso
INSERT INTO rol_permiso (rol_id, permiso_id)
SELECT r.id, p.id FROM roles r JOIN permisos p ON TRUE
WHERE r.codigo = 'SOLICITANTE'
  AND p.codigo IN ('TICKET_CREAR', 'TICKET_VER_PROPIOS', 'TICKET_REABRIR', 'BITACORA_VER');

INSERT INTO rol_permiso (rol_id, permiso_id)
SELECT r.id, p.id FROM roles r JOIN permisos p ON TRUE
WHERE r.codigo = 'TECNICO'
  AND p.codigo IN ('TICKET_VER_ASIGNADOS', 'TICKET_CAMBIAR_ESTADO', 'BITACORA_ESCRIBIR', 'BITACORA_VER');

INSERT INTO rol_permiso (rol_id, permiso_id)
SELECT r.id, p.id FROM roles r JOIN permisos p ON TRUE
WHERE r.codigo = 'COORDINADOR'
  AND p.codigo IN ('TICKET_VER_TODOS', 'TICKET_ASIGNAR', 'TICKET_CAMBIAR_ESTADO',
                   'BITACORA_ESCRIBIR', 'BITACORA_VER', 'REPORTE_VER');

INSERT INTO rol_permiso (rol_id, permiso_id)
SELECT r.id, p.id FROM roles r JOIN permisos p ON TRUE
WHERE r.codigo = 'ADMINISTRADOR';

-- ------------------------------------------------------------ estados
INSERT INTO estados (codigo, nombre, descripcion, color, orden, es_inicial, es_final, pausa_sla, es_sistema, activo) VALUES
    ('NUEVO',               'Nuevo',                 'Ticket registrado y pendiente de asignacion', '#6B7280', 1, TRUE,  FALSE, FALSE, TRUE, TRUE),
    ('EN_ANALISIS',         'En analisis',            'El tecnico esta analizando la incidencia',        '#2563EB', 2, FALSE, FALSE, FALSE, TRUE, TRUE),
    ('EN_ATENCION',         'En atencion',            'El tecnico esta atendiendo el ticket',           '#D97706', 3, FALSE, FALSE, FALSE, TRUE, TRUE),
    ('EN_ESPERA_TERCEROS',  'En espera de terceros',  'Bloqueado por un tercero; el SLA se pausa',      '#7C3AED', 4, FALSE, FALSE, TRUE,  TRUE, TRUE),
    ('RESUELTO',            'Resuelto',               'La solucion fue aplicada',                       '#059669', 5, FALSE, FALSE, FALSE, TRUE, TRUE),
    ('CERRADO',             'Cerrado',                'Ticket cerrado; solo admite reapertura',        '#111827', 6, FALSE, TRUE,  FALSE, TRUE, TRUE),
    ('REABIERTO',           'Reabierto',              'Reabierto por el solicitante',                   '#DC2626', 7, FALSE, FALSE, FALSE, TRUE, TRUE);

-- --------------------------------------------------------- transiciones
-- Matriz de transiciones de PLAN.md 4.2.
INSERT INTO transiciones (estado_origen_id, estado_destino_id)
SELECT o.id, d.id FROM estados o CROSS JOIN estados d
WHERE (o.codigo, d.codigo) IN (
    ('NUEVO', 'EN_ANALISIS'),
    ('EN_ANALISIS', 'EN_ATENCION'),
    ('EN_ANALISIS', 'EN_ESPERA_TERCEROS'),
    ('EN_ATENCION', 'EN_ESPERA_TERCEROS'),
    ('EN_ATENCION', 'RESUELTO'),
    ('EN_ESPERA_TERCEROS', 'EN_ANALISIS'),
    ('EN_ESPERA_TERCEROS', 'EN_ATENCION'),
    ('RESUELTO', 'CERRADO'),
    ('REABIERTO', 'EN_ANALISIS'),
    ('REABIERTO', 'EN_ATENCION')
);

-- Los roles que pueden ejecutar cada transicion (TECNICO solo opera tickets
-- asignados a el; esa condicion la aplica PoliticaAccesoTicket en el dominio).
INSERT INTO transicion_rol (transicion_id, rol_id)
SELECT t.id, r.id FROM transiciones t
JOIN estados o ON o.id = t.estado_origen_id
JOIN estados d ON d.id = t.estado_destino_id
CROSS JOIN roles r
WHERE r.codigo IN ('TECNICO', 'COORDINADOR', 'ADMINISTRADOR');

-- La reapertura la ejecuta el solicitante dueno del ticket.
INSERT INTO transicion_rol (transicion_id, rol_id)
SELECT t.id, r.id FROM transiciones t
JOIN estados o ON o.id = t.estado_origen_id
JOIN estados d ON d.id = t.estado_destino_id
CROSS JOIN roles r
WHERE r.codigo = 'SOLICITANTE'
  AND ((o.codigo = 'RESUELTO' AND d.codigo = 'REABIERTO')
    OR (o.codigo = 'CERRADO' AND d.codigo = 'REABIERTO'));

-- ---------------------------------------------------------- prioridades
INSERT INTO prioridades (nombre, nivel, tiempo_respuesta_min, tiempo_resolucion_min, descripcion, activo) VALUES
    ('Critica', 1, 30,  240,  'Impacto severo; se atiende de inmediato', TRUE),
    ('Alta',    2, 60,  480,  'Sin alternativa de trabajo',               TRUE),
    ('Media',   3, 240, 1440, 'Afecta a una persona, hay rodeo',          TRUE),
    ('Baja',    4, 480, 4320, 'Solicitud informativa o menor',            TRUE);

-- ---------------------------------------------------------- categorias
INSERT INTO categorias (nombre, descripcion, activo) VALUES
    ('Hardware',              'Equipos fisicos y peripherals',     TRUE),
    ('Software',              'Aplicaciones y licencia de software', TRUE),
    ('Red',                   'Conectividad y acceso remoto',       TRUE),
    ('Accesos y cuentas',     'Permisos y gestion de cuentas',      TRUE),
    ('Otros',                 'Solicitudes fuera de las anteriores', TRUE);
