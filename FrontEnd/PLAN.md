# SIGET — Sistema de Gestión de Tickets de Soporte Técnico

**Alcance de este documento:** la **lógica de negocio** del sistema: qué es, quién lo usa, cómo
se comporta un ticket desde que se registra hasta que se cierra, qué puede hacer cada rol y qué
responde la API. Es el documento que manda: la implementación (Angular al frente, API REST detrás)
debe ajustarse a lo que aquí se describe.

**Marca del producto:** *SIGET*. La interfaz muestra **el producto**, no la infraestructura del
proyecto ni el nombre de ninguna institución: nada de “frontend / backend”, stacks ni nombres de
universidad. Sólo el sistema que usa el usuario final.

---

## 1. Qué es el sistema

SIGET registra, asigna, sigue y cierra **tickets de soporte técnico**. Un ticket es la petición de
ayuda de una persona (el *solicitante*) sobre un equipo, una aplicación o la red de la
organización. A partir del registro, el ticket recorre un **ciclo de vida** de siete estados, lo
atiende un técnico, lo coordina un coordinador y lo administran catálogos y usuarios un
administrador.

Cada ticket deja **historial** (bitácora) de todas las intervenciones, tiene un **código
correlativo** (`TKT-0001`, `TKT-0002`, …) y un **SLA** según su prioridad, para que el trabajo se
pueda medir y ordenar.

### 1.1 Cómo se ve el producto

| Pantalla | Qué muestra |
|---|---|
| **Acceso** (`/login`) | Marca del producto, ciclo de vida (7 estados), perfiles de acceso (4 roles) y el formulario de entrada. |
| **Inicio** (`/`) | Panel de trabajo: acción principal según el rol, ciclo de vida del ticket y **las demás áreas que el rol puede usar**. |
| **Mis tickets** (`/tickets/mios`) | Vista personal del solicitante: lo que registró y en qué estado está. |
| **Registrar ticket** (`/tickets/nuevo`) | Alta de incidencia. |
| **Tickets** (`/tickets`) | Bandeja de trabajo del equipo de soporte: filtros, orden y paginación. |
| **Detalle** (`/tickets/:id`) | Ficha del ticket, SLA, acciones disponibles y bitácora cronológica. |
| **Tablero** (`/tablero`) | Indicadores de volumen, SLA y tiempos de resolución. |
| **Catálogos** (`/admin/catalogos`) | Categorías, prioridades y estados. |
| **Usuarios** (`/admin/usuarios`) | Usuarios, roles y activación. |

---

## 2. Personas y roles

El sistema tiene **cuatro roles**. Todos pueden iniciar sesión y todos pueden comentar en la
bitácora de un ticket que pueden ver.

| Capacidad | Solicitante | Técnico | Coordinador | Administrador |
|---|:--:|:--:|:--:|:--:|
| Registrar tickets | ✅ | — | — | — |
| Ver sus propios tickets | ✅ | ✅ | ✅ | ✅ |
| Ver la bandeja completa | — | — | ✅ | ✅ |
| Ver tickets asignados a él, sin asignar y propios | — | ✅ | ✅ | ✅ |
| Comentar en la bitácora | ✅ | ✅ | ✅ | ✅ |
| Cambiar el estado de un ticket | — | ✅ | ✅ | ✅ |
| Asignar un ticket a un técnico | — | — | ✅ | — |
| Reabrir un ticket | ✅ (sólo los suyos) | — | — | — |
| Ver el tablero de indicadores | — | — | ✅ | ✅ |
| Administrar catálogos | — | — | — | ✅ |
| Administrar usuarios y roles | — | — | — | ✅ |

**Visibilidad de un ticket concreto** (el backend es la autoridad):

- **Solicitante**: sólo los tickets que él registró. Pedir el de otra persona devuelve **403**.
- **Técnico**: los que tiene asignados, los que todavía no tiene nadie y los que él mismo registró.
- **Coordinador y administrador**: todos.

El menú lateral y la pantalla de inicio se construyen desde una **lista declarativa** con los
roles de cada sección, de modo que **cada usuario ve únicamente sus opciones**.

---

## 3. Ciclo de vida del ticket

### 3.1 Los siete estados

| # | Estado | Significado | ¿SLA corriendo? |
|---|---|---|:--:|
| 1 | `Nuevo` | Registrado, pendiente de triage. | Sí |
| 2 | `En análisis` | El técnico está diagnosticando. | Sí |
| 3 | `En atención` | El técnico está ejecutando la solución. | Sí |
| 4 | `En espera de terceros` | Depende de un proveedor u otra área. | Sí |
| 5 | `Resuelto` | Solución aplicada; falta la confirmación del solicitante. | No |
| 6 | `Cerrado` | Caso terminado. | No |
| 7 | `Reabierto` | El solicitante lo reabrió; vuelve al ciclo. | Sí |

`Cerrado` es un **estado final**: no tiene transiciones de salida. La única forma de continuar es
la **reapertura**, que devuelve el ticket a `Reabierto`.

### 3.2 Matriz de transiciones

| Estado actual | Transiciones permitidas |
|---|---|
| `Nuevo` | `En análisis` |
| `En análisis` | `En atención`, `En espera de terceros` |
| `En espera de terceros` | `En atención` |
| `En atención` | `En espera de terceros`, `Resuelto` |
| `Resuelto` | `Cerrado` |
| `Cerrado` | — (sólo la reapertura) |
| `Reabierto` | `En análisis` |

**El servidor es la autoridad.** Una transición que no está en la tabla se rechaza con **409** y un
mensaje que explica la regla incumplida (qué se intentó hacer y qué transiciones sí eran posibles).
La interfaz, por su parte, pide al backend las `transicionesPermitidas[]` de cada ticket y
**deshabilita** las opciones que el servidor no aceptaría; si aun así se envía una transición
inválida, el 409 se muestra en la pantalla **sin** cambiar el estado en pantalla.

---

## 4. Reglas de negocio

### 4.1 Registro de un ticket

- Sólo el **solicitante** puede registrar tickets (403 para los demás roles).
- Campos obligatorios: **título, descripción, categoría y prioridad**. Si falta alguno, el
  servidor responde **400** con el error por campo; la interfaz lo muestra junto al campo y
  mantiene deshabilitado el botón de envío mientras el formulario sea inválido.
- El ticket nace con código correlativo **`TKT-000N`** (único e irrepetible), estado `Nuevo`, sin
  técnico y con el **SLA de su prioridad**.
- El solicitante queda registrado como autor del ticket.

### 4.2 Asignación a un técnico

- Sólo el **coordinador** asigna (403 para los demás roles).
- El técnico asignado debe **existir**, estar **activo** y tener el rol `TECNICO`; si el rol no
  es el correcto, el servidor responde **400** con el error en el campo.
- La asignación (o reasignación) queda **registrada en la bitácora** y actualiza la fecha de
  asignación del ticket.

### 4.3 Cambio de estado

- Lo pueden hacer **técnico y coordinador** (403 para los demás roles).
- Sólo se aceptan las transiciones de la matriz (§3.2); el resto, **409**.
- Cada cambio genera una entrada de bitácora `CAMBIO_ESTADO` con el comentario del usuario o, si
  no lo escribe, con el texto por defecto («Estado actualizado de «X» a «Y»»).
- Al pasar a `Resuelto` se registra la **fecha de resolución**; al reabrir, esa fecha se anula.

### 4.4 Bitácora

- Tipos de entrada: `COMENTARIO`, `ASIGNACION`, `CAMBIO_ESTADO`, `REAPERTURA`.
- **Todos los roles** pueden comentar en un ticket que pueden ver; el comentario no puede ir vacío
  (400).
- El historial se devuelve **ordenado cronológicamente** y las entradas anteriores **no se
  alteran** al añadir una nueva.

### 4.5 Reapertura

- Sólo el **solicitante** y sólo **sus propios tickets** (403 en caso contrario).
- Sólo es posible desde `Resuelto` o `Cerrado`; desde cualquier otro estado, **409**.
- El **motivo es obligatorio** (400).
- El ticket pasa a `Reabierto`, **vuelve a estar dentro del SLA** (se anula la fecha de
  resolución) y se registra una entrada `REAPERTURA` con el motivo.

### 4.6 Consulta de tickets

- El detalle de un ticket devuelve su **bitácora** y sus **transiciones permitidas** para el rol
  que pregunta.
- El **SLA se recalcula en cada lectura**: no se guarda en el ticket, para que no parezca dentro de
  plazo después de vencer.

### 4.7 Listados, filtros, orden y paginación

- **Filtros** combinables: estado, prioridad, técnico y rango de fechas (`desde` / `hasta`).
- **Orden**: `campo,direccion` (`codigo`, `titulo`, `estado`, `prioridad`, `slaHoras`, `creadoEn`,
  `actualizadoEn`). Por defecto, `creadoEn,desc` (los más recientes primero).
- **Paginación**: `page` (base 0) y `size` (10 por defecto). La respuesta incluye
  `{ content, page, size, total, totalPages }`.

### 4.8 Catálogos (categorías, prioridades, estados)

- Sólo el **administrador** los gestiona (403 para los demás roles).
- **Categorías**: nombre, descripción, activo.
- **Prioridades**: nombre, descripción, activo y **SLA en horas** (`slaHoras`).
- **Estados**: nombre, descripción, activo, **orden** (1…7) y **es final** (`Cerrado`).
- El nombre es **único** dentro de cada catálogo: un duplicado se rechaza con **409**.
- Un estado cuyo nombre **no pertenece al flujo** no puede usarse en una transición (400).
- Un catálogo recién creado se usa **de inmediato**: la categoría o prioridad nueva aparece en el
  formulario de registro de ticket.

### 4.9 Usuarios y roles

- Sólo el **administrador** crea, edita, desactiva y borra usuarios (403 para los demás roles).
- Campos: nombres, apellidos, **correo (único)**, contraseña, rol y activo. Un correo repetido se
  rechaza con el error en el campo.
- Un usuario **desactivado** no puede iniciar sesión ni recibir tickets asignados.
- El **directorio** de usuarios (`GET /usuarios`) lo pueden consultar técnico y coordinador (lo
  necesitan para asignar) y el administrador (para gestionarlo); el solicitante recibe **403**.

### 4.10 Tablero de indicadores

Visible para **coordinador y administrador**, con filtro de rango de fechas. Ochos indicadores:

| Indicador | Cómo se calcula |
|---|---|
| `totalTickets` | Número de tickets del período. |
| `porEstado` | Tickets por cada uno de los 7 estados (aunque alguno sea cero). |
| `porPrioridad` | Tickets por prioridad. |
| `porTecnico` | Tickets por técnico (sólo los que tienen técnico asignado). |
| `tiempoPromedioPrimeraRespuestaHoras` | Media de las horas hasta la **primera entrada de bitácora** posterior a la creación. |
| `tiempoPromedioResolucionHoras` | Media de las horas entre la creación y la **fecha de resolución**. |
| `cumplimientoSlaPorcentaje` | % de tickets **no vencidos** (resueltos a tiempo o dentro de plazo). |
| `slaVencidoPorcentaje` | % de tickets **vencidos** sin resolverse (suma 100 con el anterior). |

---

## 5. SLA

- El SLA comprometido sale de la **prioridad** del ticket: Alta 4 h, Media 24 h, Baja 72 h (las
  prioridades son administrables, así que el valor real vive en el catálogo).
- El SLA **corre** mientras el ticket está en un estado abierto (`Nuevo`, `En análisis`,
  `En atención`, `En espera de terceros`, `Reabierto`) y **se detiene** al resolverse o cerrarse.
- `slaVencido` = ticket abierto ∧ horas transcurridas > `slaHoras`.
- `horasRestantesSla` = `slaHoras` − transcurrido; es `null` si el ticket está cerrado **o** ya
  venció (en ese caso el dato relevante es `slaVencido`).
- El SLA **se recalcula en cada lectura**, nunca se guarda: un ticket no puede seguir pareciendo
  dentro de plazo después de que su SLA haya vencido.

---

## 6. Pantallas y rutas

| Ruta | Componente | Guard | Roles |
|---|---|---|---|
| `/login` | `features/auth/login` | — (público) | Todos |
| `/` | `features/home` | `authGuard` | Todos (muestra las áreas de su rol) |
| `/tickets` | `features/tickets/ticket-list` | `authGuard` + `roleGuard` | Técnico, Coordinador, Administrador |
| `/tickets/mios` | `features/tickets/ticket-list` (ámbito personal) | `authGuard` + `roleGuard` | Solicitante |
| `/tickets/nuevo` | `features/tickets/ticket-form` | `authGuard` + `roleGuard` | Solicitante |
| `/tickets/:id` | `features/tickets/ticket-detail` | `authGuard` | Todos (el backend concede o deniega con 403) |
| `/tablero` | `features/dashboard/dashboard` | `authGuard` + `roleGuard` | Coordinador, Administrador |
| `/admin/catalogos` | `features/catalogs/catalog-admin` | `authGuard` + `roleGuard` | Administrador |
| `/admin/usuarios` | `features/users/user-admin` | `authGuard` + `roleGuard` | Administrador |
| `/403` | `features/errors/access-denied` | — | Todos |
| `/not-found` | `features/errors/not-found` | — | Todos |

`roleGuard` lee los roles declarados en la ruta (`data.roles`); si la sesión no tiene ninguno,
redirige a `/403` con `returnUrl`.

---

## 7. Errores: qué responde el servidor y qué hace la interfaz

| Código | Situación | Comportamiento en la interfaz |
|:---:|---|---|
| 200/201 | Operación exitosa | Se actualiza la vista y se confirma con un aviso. |
| 400 | Datos inválidos | Errores de validación **junto a cada campo**. |
| 401 | Token ausente/inválido o credenciales incorrectas | Cierra la sesión y vuelve a `/login`. |
| 403 | Rol sin permiso | Mensaje de acceso denegado (pantalla `/403` si es una ruta protegida). |
| 404 | Recurso inexistente | Estado de error con opción de volver al listado. |
| 409 | Regla de negocio incumplida (transición, correo duplicado) | Mensaje de la regla incumplida **sin** mutar la vista. |
| 5xx | Error del servidor | Mensaje genérico con opción **Reintentar**. |

**Estados obligatorios en listados y detalles:** *cargando*, *vacío* (con acción contextual: «Nuevo
ticket», «Limpiar filtros») y *error* (con botón **Reintentar** que vuelve a consultar).

---

## 8. Contrato de API

**Sobre de respuesta:**

```jsonc
// éxito
{ "data": { ... }, "message": "…" }                                              // 200 / 201

// error
{ "status": 400, "message": "…", "errors": { "titulo": "campo obligatorio" } }   // 400 con errores por campo
```

| # | Método y ruta | Uso | Rol | Cuerpo / Query |
|---|---|---|---|---|
| 1 | `POST /api/auth/login` | Iniciar sesión | Todos | `{email, password}` → `{token, user:{id,email,fullName,roles[]}}` |
| 2 | `POST /api/tickets` | Registrar ticket | Solicitante | `{titulo, descripcion, categoriaId, prioridadId}` → `201 {id, codigo, estado}` |
| 3 | `GET /api/tickets` | Listar con filtros | Técnico, Coord., Adm. | `?estado=&prioridad=&tecnicoId=&desde=&hasta=&page=&size=&sort=` |
| 4 | `GET /api/tickets/{id}` | Detalle | Según §2 | → `{…ticket, bitacora[], transicionesPermitidas[]}` |
| 5 | `PUT /api/tickets/{id}/asignacion` | Asignar técnico | Coordinador | `{tecnicoId}` |
| 6 | `PATCH /api/tickets/{id}/estado` | Cambiar estado | Técnico, Coord. | `{estadoId, comentario?}` → `409` si la transición no vale |
| 7 | `GET /api/tickets/{id}/bitacora` | Historial | Según §2 | → `[{id, autor, fechaHora, tipo, comentario}]` |
| 8 | `POST /api/tickets/{id}/bitacora` | Registrar avance | Todos (si pueden verlo) | `{comentario, tipo}` |
| 9 | `POST /api/tickets/{id}/reapertura` | Reabrir | Solicitante | `{motivo}` → `409` si no es elegible |
| 10 | `GET/POST/PUT/DELETE /api/categorias` | Catálogo de categorías | Administrador | CRUD estándar |
| 11 | `GET/POST/PUT/DELETE /api/prioridades` | Catálogo de prioridades | Administrador | `{nombre, slaHoras}` |
| 12 | `GET/POST/PUT/DELETE /api/estados` | Catálogo de estados | Administrador | `{nombre, orden, esFinal}` |
| 13 | `GET /api/usuarios` | Directorio | Técnico, Coord., Adm. | `?rol=` |
| 14 | `GET/POST/PUT/DELETE /api/usuarios` | Gestión de usuarios | Administrador | `{nombres, apellidos, correo, password, rolId, activo}` |
| 15 | `GET /api/reportes/indicadores` | Tablero | Coordinador, Adm. | `?desde=&hasta=` |
| 16 | `GET /api/roles` | Catálogo de roles | Administrador | — |

---

## 9. Cómo se ejecuta hoy

- La interfaz es una SPA (Angular, rutas *lazy*) que consume la API REST por `/api` (mismo origen,
  sin CORS).
- Mientras el backend real no exista, la aplicación usa un **backend simulado** en
  `core/mock/` que reproduce **exactamente** el contrato y las reglas de este documento: la matriz
  de transiciones, el SLA, la reapertura, los permisos por rol, el código correlativo y el correo
  único. Se activa sólo en desarrollo (`environment.useMockApi`) y el build de producción lo
  excluye del bundle; cuando el backend real esté listo, basta con poner `useMockApi: false`:
  **las pantallas no cambian**.
- Los datos del simulador son **efímeros** (viven en memoria y se reinician al recargar) y las
  credenciales de prueba son **sólo de demostración**: `admin@admin.com` / `admin@admin.com`
  (administrador) y `solicitante@`, `tecnico@`, `coordinador@` (`…@upc.edu.pe`) con contraseña
  `Password123!`.

---

## 10. Estado actual y próximos pasos

| Área | Estado |
|---|---|
| Acceso, sesión, guards y menú por rol | ✅ Hecho |
| Backend simulado con las reglas de este documento | ✅ Hecho |
| Listado, detalle, alta, asignación, cambio de estado, bitácora y reapertura | ✅ Hecho |
| Catálogos, usuarios y tablero de indicadores | ✅ Hecho |
| Backend real (API REST + persistencia) | ⬜ Pendiente: es el único bloqueo para entregar |
| Contraste final del contrato entre frontend y backend real | ⬜ Pendiente |

**Reglas que no se negocian** (vienen del §7 y del §4): el servidor es la autoridad de los
permisos y de las transiciones; un 409 **nunca** se resuelve mutando la vista a mano; y la interfaz
muestra **el producto**, no la infraestructura.
