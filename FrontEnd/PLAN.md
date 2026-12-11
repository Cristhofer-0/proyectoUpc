# Plan de implementación del Frontend — SIGET

**Proyecto:** Sistema de Gestión de Tickets de Soporte Técnico (SIGET)
**Módulo:** `FrontEnd/` — Angular 22 (standalone, signals, zoneless, Vitest)
**Alcance de este documento:** únicamente la **capa de presentación** (Angular). El backend
Spring Boot se trata aquí sólo como el contrato REST que el frontend consume.
**Basado en:** `IS303_Enunciado_del_Trabajo_Final-Open_Source_Software (1).md`
(cap. I, cap. II y cap. III §5.1)

---

## 1. Resumen ejecutivo

El frontend ya tiene la base estructural (Angular 22, zoneless, signals, Vitest, layout con
header/sidebar/footer, pantalla de login funcional, `AuthService` + `authInterceptor` +
`authGuard`, `ApiService` con URL base y proxy a `localhost:8080`). El enunciado exige, además,
**Angular Material**, un conjunto de pantallas para las 12 historias de usuario, control de acceso
por 4 roles, manejo centralizado de errores, estados de carga/vacío/error, **cobertura ≥ 95 %**,
Quality Gate de SonarQube, Dockerfile y evidencia de funcionamiento (10 figuras).

El plan se organiza en **3 sprints**, en línea con el cronograma del documento, y en **5 ejes de
trabajo** (E0 Fundamentos → E5 Calidad/Entrega). Cada eje tiene tareas con ID, HU asociada,
responsable (según la definición de roles del equipo) y criterio de aceptación.

**Principio rector:** el backend **todavía no existe** (`Backend/` sólo tiene el README). Por eso el
E0 incluye el **contrato de API** (OpenAPI + colección Postman) como artefacto compartido, para que
frontend y backend avancen en paralelo sin bloqueos y sin rehacer la integración.

---

## 2. Diagnóstico: estado actual vs. lo que exige el enunciado

### 2.1 Lo que YA existe y se reutiliza

| Pieza | Ubicación actual | Estado |
|---|---|---|
| Proyecto Angular 22 standalone | `FrontEnd/` | ✅ Funciona (`ng build`/`ng test`) |
| Signals + `OnPush` + `inject()` | convención global | ✅ Correcto, alineado al doc |
| Vitest como runner | `package.json` (`vitest 4.1.12`) | ✅ Falta cobertura configurada |
| Layout (header/sidebar/footer) | `src/app/layout/` | ✅ Base; el menú es estático |
| Pantalla de login | `src/app/features/auth/login/` | ✅ Funcional; **marca incorrecta** |
| `AuthService` (login/logout/token) | `src/app/core/auth/` | ⚠️ Sólo guarda el token; **no guarda el usuario ni los roles** |
| `authInterceptor` (`Bearer` token) | `src/app/core/auth/` | ✅ Correcto |
| `authGuard` (ruta privada) | `src/app/core/auth/` | ⚠️ Sólo "hay token"; **falta `RoleGuard`** |
| `ApiService` (URL base + params) | `src/app/core/http/` | ⚠️ **Falta `patch()`** (HU-006) y soporte de filtros/arrays |
| `ApiResponse<T>` / `ApiError` | `src/app/core/models/` | ⚠️ El backend aún no fija el sobre; hay que decidirlo |
| `environment.ts` / `.development.ts` | `src/environments/` | ✅ Correcto (nombres distintos al doc, ver §3.2) |
| `proxy.conf.json` (`/api` → `:8080`) | raíz de FrontEnd | ✅ Correcto |

### 2.2 Brechas (lo que falta para cumplir el enunciado)

| # | Brecha | Impacto en el documento | Tarea |
|---|---|---|---|
| B1 | **No hay Tailwind CSS v4 ni Angular Material** | Cap. II nombra Angular Material; el proyecto se estiliza con Tailwind | E0-T3 |
| B2 | **No hay `ErrorInterceptor`** | §5.1.1 lo lista en `core/`; §5.1.3 Tabla 3 | E0-T6 |
| B3 | **No hay `RoleGuard` ni roles en sesión** | Roles solicitante/técnico/coordinador/administrador | E0-T5, E0-T7 |
| B4 | **Falta `shared/`**: carga, vacío, error, paginador | §5.1.1 Tabla 1 | E1 |
| B5 | **Falta `features/tickets/`** completo (form, list, detail, assign, status, bitácora) | HU-002..007, HU-010, HU-012 | E2 |
| B6 | **Falta `features/catalogs/`** y **`features/users/`** | HU-008, HU-011 | E3 |
| B7 | **Dashboard vacío** (sin indicadores ni gráficos) | HU-009, §5.1.6.3 CP-019 | E4 |
| B8 | **Sin cobertura de código** configurada | Tabla 5: cobertura ≥ 95 % | E5-T1 |
| B9 | **Sin SonarQube** (ni `sonar-project.properties` ni lint) | Tabla 11: Quality Gate aprobado, 0 bugs | E5-T2 |
| B10 | **Sin Dockerfile / nginx / docker-compose** | Cap. II: "Se configurarán archivos Dockerfile" | E5-T4 |
| B11 | **Sin CI** que ejecute build, test, cobertura y Sonar | Evidencia de §5.1.6 reproducible | E5-T3 |
| B12 | **Sin colección Postman** ni contrato OpenAPI | Tabla 7 (CP-002, CP-012..CP-015) | E0-T1 |
| B13 | **Marca del producto incorrecta**: "proyectoUpc" / "Sistema de gestión académica" | El producto es SIGET; las 10 figuras deben ser de SIGET | E0-T2 |
| B14 | **`ApiService` sin `patch()`** ni filtros compuestos | HU-006 (PATCH), HU-003 (filtros), HU-012 (sort) | E0-T4 |
| B15 | **Los mockups del doc dicen "SISTEMA DE GESTION DE CITAS"** | Figuras 1-10 deben ser de SIGET | E0-T2 |

### 2.3 Errores del enunciado a corregir (documento, no código)

- **HU-012** tiene la descripción copiada de HU-011 ("Como administrador, quiero crear, editar y
  desactivar usuarios…"). La descripción correcta es: *"Como usuario, quiero paginar y ordenar los
  listados para navegar grandes volúmenes de tickets de forma ordenada."*
- **Tabla 1** nombra `environments/environment.prod.ts`; el proyecto usa `environment.ts` (producción)
  + `environment.development.ts`. Se ajusta el **texto del documento**, no el código (§3.2).
- "Spring Backlog" → "**Sprint Backlog**".
- Los mockups (Figuras 1-3) están rotulados "GESTION DE CITAS": sirven de referencia de maquetación,
  pero las capturas finales deben ser de SIGET.

---

## 3. Decisiones de arquitectura

### 3.1 Angular Material + Tailwind CSS v4: cómo se introducen

El enunciado nombra Angular Material (botones, tablas, tarjetas, diálogos) y el proyecto se
implementa con **Tailwind CSS v4** como sistema de estilos. Ambos son complementarios: Tailwind
resuelve el layout y el estilo utilitario; Material aporta los componentes de UI con
comportamiento que no conviene reimplementar (tabla con ordenamiento, paginador, diálogos,
datepicker, snackbar).

**Decisión:** Tailwind v4 es la fuente de verdad del estilo. Material se integra como
**librería de componentes**, con su tema en **CSS puro** (sin SCSS).

| Necesidad | Implementación |
|---|---|
| Layout, espaciado, tipografía, color, responsive | **Tailwind v4** (utilities en las plantillas) |
| Tokens de diseño del proyecto | `@theme` de Tailwind v4 en `src/styles.scss` |
| Tabla de tickets, catálogos, usuarios | `MatTable` + `MatSort` (ordenamiento con datos paginados por el backend) |
| Paginador | `MatPaginator` (envuelto en `shared/paginator/`) |
| Diálogos (asignar, cambiar estado, confirmar) | `MatDialog` |
| Formularios | `MatFormField`, `MatInput`, `MatSelect`, `MatDatepicker` |
| Estados y prioridades | `MatChip` |
| Avisos y confirmaciones | `MatSnackBar` |
| Carga / vacío / error | Componentes propios `shared/` con Tailwind (el doc los pide explícitos) |
| Gráficos del tablero | `ng2-charts@11` + `chart.js@4` |

**Configuración (verificada empíricamente en este repositorio):**

- `tailwindcss@4.3.5` + `@tailwindcss/postcss@4.3.5` + `postcss@8.5.6` en `devDependencies`.
- `.postcssrc.json` en la raíz del frontend:
  ```json
  { "plugins": { "@tailwindcss/postcss": {} } }
  ```
  Angular 22 detecta `postcss.config.json` y `.postcssrc.json` automáticamente. Ojo: si existe un
  `postcss.config.json`/`.postcssrc.json`, Angular **desactiva** su soporte nativo de Tailwind
  (`getTailwindConfig` sólo se usa cuando no hay config de PostCSS propia), por eso la config
  anterior es la correcta y la única.
- `src/styles.scss`:
  ```scss
  @import 'tailwindcss';
  @import '@angular/material/prebuilt-themes/azure-blue.css';

  @theme {
    --color-primary: #1d4ed8;
    --color-primary-dark: #1e40af;
    --color-surface: #ffffff;
    --color-surface-alt: #f1f5f9;
    --color-border: #e2e8f0;
    --color-text: #0f172a;
    --color-text-muted: #64748b;
  }
  ```
  El tema de Material 22 se importa como **CSS prebuilt** (`prebuilt-themes/azure-blue.css`), que
  sólo emite las variables `--mat-sys-*`. Así **no hace falta el mixin Sass `mat.theme()`** ni
  ningún fichero `.scss` de theming: todo el styling vive en Tailwind.
- **Comprobado en este repo**: con esta configuración el build compila Material (`MatCard`,
  `MatTable`, `MatPaginator`) y Tailwind a la vez, Tailwind escanea las plantillas `.html` de los
  componentes y genera las utilities, y el bundle CSS contiene a la vez el preflight de Tailwind
  y las variables `--mat-sys-*` de Material.

**Sobre el tema de Material:** `azure-blue` es el prebuilt más cercano a la paleta actual del
proyecto (`--color-primary: #1d4ed8`). Los colores de estado/prioridad (Alta/Media/Baja, SLA
vencido/cumplido) se declaran como tokens propios en `@theme` y se reutilizan en chips, badges y
gráficos.

**Animaciones:** Material v22 ya **no** declara `@angular/animations` como peer y `ng add` elimina
esa dependencia; los componentes animan con CSS nativo. No hay que añadir `provideAnimationsAsync()`
ni instalar el paquete de animaciones. Además, el proyecto es **zoneless** (sin `zone.js`).

**Coste:** +3 paquetes de dev (Tailwind + PostCSS), +2 de runtime (`@angular/material`,
`@angular/cdk`) y +2 (`ng2-charts`, `chart.js`).
**Riesgo:** el `budgets` de producción (500 kB warning / 1 MB error) puede saltar al añadir Material;
mitigación en E5-T5 (subir budgets de forma justificada y verificar el *bundle* por ruta, ya que
todo es lazy).

### 3.2 Estructura de carpetas objetivo (§5.1.1 Tabla 1)

```
FrontEnd/src/
├── app/
│   ├── core/                          singletons de aplicación
│   │   ├── config/app-config.ts       (existente) + flags de paginación por defecto
│   │   ├── http/
│   │   │   ├── api-service.ts         (existente) + patch() + filtros
│   │   │   └── error-interceptor.ts    NUEVO  → Tabla 3 del doc
│   │   ├── auth/
│   │   │   ├── auth-service.ts         (existente) + sesión y roles
│   │   │   ├── auth-interceptor.ts     (existente)
│   │   │   ├── auth-guard.ts           (existente)
│   │   │   └── role-guard.ts           NUEVO
│   │   └── models/                    tipos de transporte (ApiResponse, ApiError)
│   │
│   ├── shared/                        piezas reutilizables, sin estado global
│   │   ├── models/                    interfaces de dominio (Ticket, Bitácora, Catálogo…)
│   │   ├── ui/button/                 (existente) → re-estilizado sobre Material
│   │   ├── ui/card/                   (existente) → re-estilizado sobre Material
│   │   ├── ui/loading-state/          NUEVO  (CP-016)
│   │   ├── ui/empty-state/            NUEVO  (CP-016)
│   │   ├── ui/error-state/            NUEVO  (CP-016)
│   │   ├── ui/status-chip/            NUEVO
│   │   ├── ui/priority-chip/          NUEVO
│   │   ├── ui/page-header/            NUEVO
│   │   ├── paginator/                 NUEVO  (envuelve MatPaginator)
│   │   └── pipes/                     (existente) initials-pipe
│   │
│   ├── layout/                        shell (existente) → menú por rol
│   │   └── header/                    → badge de rol + menú de usuario
│   │
│   └── features/                      áreas de negocio, lazy
│       ├── home/                      (existente) redirige según rol
│       ├── auth/login/                (existente) → marca SIGET
│       ├── tickets/
│       │   ├── ticket-list/           NUEVO  HU-003 + HU-012
│       │   ├── ticket-form/            NUEVO  HU-002
│       │   ├── ticket-detail/          NUEVO  HU-004 + HU-010 (acción Reabrir)
│       │   ├── ticket-assign/          NUEVO  HU-005 (diálogo)
│       │   ├── ticket-status/          NUEVO  HU-006 (diálogo)
│       │   └── bitacora/               NUEVO  HU-007
│       ├── catalogs/catalog-admin/     NUEVO  HU-008 (categorías/prioridades/estados)
│       ├── users/user-admin/           NUEVO  HU-011
│       └── dashboard/dashboard/        (existente, vacío) → HU-009
└── environments/                      environment.ts + environment.development.ts
```

> **Nota de trazabilidad:** la Tabla 1 del doc lista los modelos en `shared/`. En el proyecto los
> tipos de transporte ya viven en `core/models/`. Se **mantienen ahí** (`core/models/api-response.ts`)
> y se **agregan** los modelos de dominio en `shared/models/`, que es lo que el documento pide.
> El texto de la Tabla 1 se actualiza en el capítulo 3 para reflejar esta decisión.

### 3.3 Rutas y control de acceso

| Ruta | Componente | Guard | Roles |
|---|---|---|---|
| `/login` | `features/auth/login` | — (público) | Todos |
| `/` | `features/home` | `authGuard` | Todos (redirige al destino del rol) |
| `/tickets` | `features/tickets/ticket-list` | `authGuard` + `RoleGuard` | Técnico, Coordinador, Administrador |
| `/tickets/mios` | mismo componente, filtro `solicitante=yo` | `authGuard` | Solicitante |
| `/tickets/nuevo` | `features/tickets/ticket-form` | `authGuard` + `RoleGuard` | Solicitante |
| `/tickets/:id` | `features/tickets/ticket-detail` | `authGuard` | Según permisos del backend (403) |
| `/tablero` | `features/dashboard/dashboard` | `authGuard` + `RoleGuard` | Coordinador, Administrador |
| `/admin/catalogos` | `features/catalogs/catalog-admin` | `authGuard` + `RoleGuard` | Administrador |
| `/admin/usuarios` | `features/users/user-admin` | `authGuard` + `RoleGuard` | Administrador |
| `/403` | `shared`/error page | — | Todos |

`RoleGuard` lee `route.data['roles']` y, si la sesión no tiene ninguno de ellos, redirige a `/403`
con `queryParams.returnUrl`. El menú lateral se construye desde una lista declarativa
(`NAV_ITEMS` con `roles`), de modo que **cada usuario ve únicamente las opciones de su rol**
(criterio de la prueba manual PM-01).

### 3.4 Estrategia de estado

Sin NgRx/Redux: **servicios con signals** (`toSignal` sobre observables HTTP) + estado local de
componente con signals. Es suficiente para el alcance del curso, mantiene el bundle pequeño y es
coherente con el estilo ya presente (`login.ts` usa `signal()`).

Regla: los servicios devuelven `Observable<T>` tipado; los componentes exponen
`readonly datos = toSignal(svc.listar(...), { initialValue: [] })` y un signal de error/carga.
`HttpClient` con `withInterceptors([authInterceptor, errorInterceptor])`.

### 3.5 Contrato de API (propuesta a acordar con el equipo backend)

Es el artefacto que desbloquea el trabajo en paralelo. Se materializa como **OpenAPI 3.1**
(`postman/openapi/siget.yaml`) y **colección Postman** (`postman/collections/siget.postman_collection.json`).

**Sobre de respuesta (decidir y documentar en §5.1.3):**

```jsonc
// éxito
{ "data": { ... }, "message": "…" }          // 200 / 201

// error (Spring ProblemDetail adaptado)
{ "status": 400, "message": "…", "errors": { "titulo": "campo obligatorio" } }  // 400 con errores por campo
```

**Endpoints (Tabla 2 del doc, con el detalle que el frontend necesita):**

| # | Método y ruta | HU | Rol | Body / Query | Respuesta |
|---|---|---|---|---|---|
| 1 | `POST /api/auth/login` | HU-001 | Todos | `{email, password}` | `{data:{token, user:{id,email,fullName,roles[]}}}` |
| 2 | `POST /api/tickets` | HU-002 | Solicitante | `{titulo, descripcion, categoriaId, prioridadId}` | `201 {data:{id, codigo, estado}}` |
| 3 | `GET /api/tickets` | HU-003 | Técnico, Coord., Adm. | `?estado=&prioridad=&tecnicoId=&desde=&hasta=&page=&size=&sort=` | `200 {data:{content[], page, size, total, totalPages}}` |
| 4 | `GET /api/tickets/{id}` | HU-004 | Según permisos | — | `200 {data:{…ticket, bitacora[], transicionesPermitidas[]}}` |
| 5 | `PUT /api/tickets/{id}/asignacion` | HU-005 | Coordinador | `{tecnicoId}` | `200 {data:{…ticket}}` |
| 6 | `PATCH /api/tickets/{id}/estado` | HU-006 | Técnico | `{estadoId, comentario?}` | `200 {data:{…ticket}}` / `409` si la transición es inválida |
| 7 | `GET /api/tickets/{id}/bitacora` | HU-007 | Técnico | — | `200 {data:[{id, autor, fechaHora, tipo, comentario}]}` |
| 8 | `POST /api/tickets/{id}/bitacora` | HU-007 | Técnico | `{comentario, tipo}` | `201 {data:{…entrada}}` |
| 9 | `GET/POST/PUT/DELETE /api/categorias` | HU-008 | Administrador | — | CRUD estándar |
| 10 | `GET/POST/PUT/DELETE /api/prioridades` | HU-008 | Administrador | `{nombre, slaHoras}` | CRUD estándar |
| 11 | `GET/POST/PUT/DELETE /api/estados` | HU-008 | Administrador | `{nombre, orden, esFinal}` | CRUD estándar |
| 12 | `GET /api/reportes/indicadores` | HU-009 | Coordinador | `?desde=&hasta=` | ver §4.4 |
| 13 | `POST /api/tickets/{id}/reapertura` | HU-010 | Solicitante | `{motivo}` | `200 {data:{…ticket}}` / `409` |
| 14 | `GET/POST/PUT/DELETE /api/usuarios` | HU-011 | Administrador | `{nombres, apellidos, correo, password, rolId, activo}` | CRUD estándar |

**Estados del ciclo de vida (7):** `Nuevo`, `En análisis`, `En atención`, `En espera de terceros`,
`Resuelto`, `Cerrado`, `Reabierto`.

**Regla de transiciones (crítica para HU-006 / CP-001):** el **servidor** es la autoridad y
bloquea las transiciones no permitidas con **HTTP 409**. El frontend hace dos cosas:
1. el detalle del ticket devuelve `transicionesPermitidas[]` → la UI **deshabilita** las opciones no
   válidas (UX);
2. si aun así se envía una transición inválida, el `ErrorInterceptor` captura el 409 y muestra el
   mensaje de la regla incumplida (§4.5), sin dejar la vista desincronizada.

**Indicadores (endpoint 12):**

```jsonc
{
  "data": {
    "totalTickets": 128,
    "porEstado":      [{ "estado": "Nuevo", "total": 24 }, "…"],
    "porPrioridad":   [{ "prioridad": "Alta", "total": 18 }, "…"],
    "porTecnico":     [{ "tecnico": "A. Pérez", "total": 21 }, "…"],
    "tiempoPromedioPrimeraRespuestaHoras": 1.8,
    "tiempoPromedioResolucionHoras": 26.4,
    "cumplimientoSlaPorcentaje": 92.5,
    "slaVencidoPorcentaje": 7.5
  }
}
```

---

## 4. Plan de trabajo por ejes

Cada tarea: **ID · HU · responsable · criterio de aceptación (CA)**. Responsables según la
definición de roles del capítulo I (Daniel, Cristhofer, Jhon, Yaneli).

### E0 — Fundamentos transversales (Sprint 1, semana 1)

| ID | Tarea | HU | Resp. | CA |
|---|---|---|---|---|
| E0-T1 | **Contrato de API**: redactar `postman/openapi/siget.yaml` (OpenAPI 3.1) + colección Postman con los 14 endpoints, variables `baseUrl`/`token`, y tests de los códigos HTTP de la Tabla 3 | todas | Daniel | `postman spec lint` sin errores; la colección corre contra un stub y devuelve 401 sin token |
| E0-T2 | **Rebranding a SIGET**: `APP_CONFIG.appName`, login (wordmark "SIGET", tagline "Sistema de Gestión de Tickets de Soporte Técnico"), header, footer, `index.html` (title, favicon) | HU-001 | Cristhofer | No queda la cadena "proyectoUpc" ni "gestión académica" en `src/` |
| E0-T3 | **Tailwind v4 + Angular Material**: `tailwindcss@4.3.5` + `@tailwindcss/postcss@4.3.5` + `postcss@8.5.6` (dev) y `@angular/material@22.3.3` + `@angular/cdk@22.3.3` (pin exacto). Crear `.postcssrc.json` y `src/styles.scss` con `@import 'tailwindcss'` + `@import '@angular/material/prebuilt-themes/azure-blue.css'` + bloque `@theme` con los tokens del proyecto. **Sin Sass y sin `mat.theme()`**: el tema de Material va como CSS prebuilt. Migrar los estilos de `app-button`/`app-card` y del resto de componentes a utilities de Tailwind | transversal | Yaneli | `npm run build` sin errores; el CSS emitido contiene preflight de Tailwind y `--mat-sys-*` de Material; ninguna regla de estilo queda en `.scss` de componente salvo lo que Tailwind no cubra |
| E0-T4 | **API base**: añadir `patch()` y `delete()` ya existente; soporte de query params repetidos/array; `ApiService` sobre el sobre `{data}` con unwrap opcional | transversal | Daniel | Tests unitarios de `ApiService` cubren GET con filtros, POST, PUT, PATCH y DELETE |
| E0-T5 | **`RoleGuard`** + roles en la sesión: `AuthService` persiste `{token, user}`; expone `user`, `roles`, `hasRole()`; el login guarda también el usuario | HU-001 | Cristhofer | Un usuario técnico no entra a `/admin/usuarios` (redirige a `/403`); la sesión sobrevive a un F5 |
| E0-T6 | **`ErrorInterceptor`** que traduce los códigos HTTP a comportamiento de UI (Tabla 3 del doc) | transversal | Daniel | Test por cada código: 200/201, 400, 401, 403, 404, 409, 5xx |
| E0-T7 | **Limpieza de `auth-service`**: usar `ApiService` en vez de `HttpClient` directo; `logout()` centralizado (limpia storage + `router`) | HU-001 | Cristhofer | Sin llamadas directas a `HttpClient` fuera de `core/http` |

### E1 — `shared/`, layout por rol y **backend simulado** (Sprint 1, semana 2)

> **Nota de arquitectura (decisión tomada en el Lote 3):** el backend Spring Boot todavía no
> existe. Para que la lógica de negocio sea **verificable y demostrable** (y para poder capturar
> las 10 figuras del capítulo 3), se implementa un **backend simulado** en `core/mock/` que
> reproduce el contrato del §3.5 y las reglas de negocio del enunciado (matriz de transiciones,
> SLA, reapertura, permisos por rol, código correlativo). Se activa sólo en desarrollo mediante
> `environment.useMockApi` y **el build de producción lo excluye del bundle**. Cuando el backend
> real exista, basta con poner `useMockApi: false`: las features no cambian. Detalle completo en
> `docs/MOCK-BACKEND.md`.

| ID | Tarea | HU | Resp. | CA |
|---|---|---|---|---|
| E1-T0 | **Backend simulado** en `core/mock/`: interceptor que enruta `/api/**`, base de datos en memoria, semilla de datos (4 usuarios por rol, 3 categorías, 3 prioridades, 7 estados, ~12 tickets), y las **reglas de negocio**: matriz de transiciones (409 si es inválida), SLA y `horasRestantesSla`, reapertura sólo desde `Resuelto`/`Cerrado`, permisos por rol, código correlativo `TKT-000N`, correo único en usuarios. Envuelto `{data,message}` y errores `{status,message,errors?}` | todas | Daniel | Build dev en verde; **build de producción sin rastro del mock en `dist/`**; tests de la matriz de transiciones, SLA, reapertura, permisos y paginación en verde |
| E1-T1 | `shared/ui/loading-state`, `empty-state`, `error-state` (con acción "Reintentar") | transversal | Yaneli | CP-016: los tres estados se ven en el listado |
| E1-T2 | `shared/paginator` (envuelve `MatPaginator`, emite `page`/`size`/`sort`) + `shared/ui/status-chip`, `priority-chip`, `page-header` | HU-003, HU-012 | Yaneli | El paginador emite los 3 valores y el listado los consume |
| E1-T3 | `shared/models`: `Ticket`, `TicketResumen`, `Bitacora`, `Categoria`, `Prioridad`, `Estado`, `Usuario`, `Rol`, `Indicadores`, `Pagina<T>`, `FiltrosTicket` | transversal | Jhon | Interfaces alineadas 1:1 con el OpenAPI de E0-T1 |
| E1-T4 | Layout: menú lateral declarativo con `roles`, badge de rol en el header, menú de usuario, botón "Salir"; estado vacío del menú según rol | HU-001 | Daniel | PM-01: cada rol ve sólo sus opciones |
| E1-T5 | Página `/403` (acceso denegado) + `not-found` | transversal | Daniel | La ruta protegida sin permiso muestra 403 con enlace de regreso |

### E2 — Ciclo de vida del ticket (Sprint 2, semanas 3-4)

| ID | Tarea | HU | Resp. | CA |
|---|---|---|---|---|
| E2-T1 | `TicketService` (listar con filtros + paginación, detalle, crear, asignar, cambiar estado, reabrir, bitácora) | HU-002..007, HU-010, HU-012 | Jhon | Tests unitarios del servicio con `HttpTestingController` por endpoint |
| E2-T2 | `ticket-list`: tabla (`MatTable`) con columnas código/título/estado/prioridad/técnico/SLA/fecha, **filtros** por estado, prioridad, técnico y rango de fechas, **ordenamiento** por columna y **paginación** | HU-003, HU-012 | Yaneli | CP-014/PM-07: los resultados corresponden a los filtros; la paginación y el orden se combinan con los filtros |
| E2-T3 | `ticket-form`: formulario reactivo con título, descripción, categoría (select), prioridad (select), validaciones en cliente, botón de envío **deshabilitado** si el formulario es inválido | HU-002 | Jhon | **CP-003**: con campos vacíos el botón queda deshabilitado y se muestran errores por campo |
| E2-T4 | `ticket-detail`: cabecera con código/estado/SLA, datos del ticket, `ticket-status` (diálogo con `transicionesPermitidas`), `ticket-assign` (diálogo con lista de técnicos), `ticket-status`, acción **Reabrir** con motivo, `bitacora` con línea de tiempo cronológica | HU-004, HU-005, HU-006, HU-010 | Yaneli / Jhon / Cristhofer | CP-017: historial en orden cronológico con autor, fecha y hora; PM-03/PM-04/PM-06 |
| E2-T5 | `ticket-status`: al recibir **409** muestra el mensaje de regla incumplida y **no** actualiza el estado en pantalla | HU-006 | Yaneli | **CP-015** (vía API) y **CP-001** (regla) reflejados en la UI |
| E2-T6 | `bitacora`: registro de avances/comentarios (formulario + timeline) | HU-007 | Jhon | PM-05: los avances aparecen en la línea de tiempo; el historial previo no se altera |

### E3 — Administración (Sprint 3, semana 5)

| ID | Tarea | HU | Resp. | CA |
|---|---|---|---|---|
| E3-T1 | `CatalogService` + `catalog-admin`: pestañas (Categorías / Prioridades / Estados), CRUD con `MatTable` + `MatDialog`, alta/edición/desactivación | HU-008 | Daniel | **CP-018**: la categoría creada aparece en el formulario de registro de ticket |
| E3-T2 | `UserService` + `user-admin`: CRUD de usuarios, asignación de rol, activar/desactivar, correo único | HU-011 | Yaneli | El correo duplicado se rechaza con mensaje en el campo (400) |

### E4 — Tablero de indicadores (Sprint 3, semana 5-6)

| ID | Tarea | HU | Resp. | CA |
|---|---|---|---|---|
| E4-T1 | `ReportService` + dashboard: KPIs (total, cumplimiento SLA %, vencido SLA %, tiempo medio de 1ª respuesta, tiempo medio de resolución) | HU-009 | Yaneli | **CP-019**: los totales y porcentajes coinciden con lo devuelto por el backend |
| E4-T2 | Gráficos (`ng2-charts`): tickets por estado (barras), por prioridad (dona), por técnico (barras horizontales), evolución mensual (línea) | HU-009 | Yaneli | Los 4 gráficos se actualizan al cambiar el rango de fechas |
| E4-T3 | Filtro de fechas (rango) reutilizable en el tablero | HU-009 | Yaneli | La query `desde`/`hasta` viaja en todos los requests del tablero |

### E5 — Calidad, integración y entrega (Sprint 3, semana 6)

| ID | Tarea | HU | Resp. | CA |
|---|---|---|---|---|
| E5-T1 | **Cobertura**: `npm i -D @vitest/coverage-v8@4.1.12`; en `angular.json` → `test.options`: `coverage: true`, `coverageReporters: ["text","lcov","html"]`, `coverageInclude: ["src/app/**/*.ts"]`, `coverageThresholds: {lines:95, statements:95, functions:90, branches:85}`; script `npm run test:coverage` | transversal | Daniel | `npm run test:coverage` **falla** si baja del umbral; cobertura ≥ 95 % en líneas |
| E5-T2 | **SonarQube**: `eslint.config.js` con `angular-eslint` + `typescript-eslint` + `eslint-plugin-sonarjs`; `sonar-project.properties` (`sonar.sources=src`, `sonar.tests=src`, `sonar.javascript.lcov.reportPaths=coverage/lcov.info`, exclusiones de `*.spec.ts` en cobertura de tests) | transversal | Daniel | Quality Gate aprobado, 0 bugs, 0 vulnerabilidades, duplicación < 3 % |
| E5-T3 | **CI (GitHub Actions)**: `build` → `lint` → `test:coverage` → `sonar-scan` → `docker build`; badge en el README | transversal | Daniel | El pipeline pasa en verde en `develop` |
| E5-T4 | **Docker**: `FrontEnd/Dockerfile` multi-stage (node build → `nginx:alpine`), `nginx.conf` con `try_files` para SPA + `location /api` → `backend:8080`; `docker-compose.yml` en la raíz con `postgres`, `backend`, `frontend` | transversal | Cristhofer | `docker compose up` levanta la app completa y `/api` responde desde nginx |
| E5-T5 | **Presupuestos de bundle** tras añadir Material; verificar que las features siguen en chunks lazy | transversal | Yaneli | `ng build --configuration production` sin errores de budget; los chunks por feature existen |
| E5-T6 | **Evidencia de funcionamiento**: capturar las 10 figuras de la Tabla 4 con la app real conectada al backend | todas | Todos | Las 10 figuras de la Tabla 4 están insertadas y corresponden a SIGET |
| E5-T7 | **Documentación**: actualizar `FrontEnd/README.md` (estructura, rutas, scripts,契约) y el capítulo 3 del documento con los datos reales (coberturas, % de aceptación, SonarQube, defectos D-01..D-0n) | todas | Daniel | El capítulo 3 no contiene "[Completar]" |

---

## 5. Trazabilidad HU → componente → servicio → endpoint (Tabla 2 del doc, completada)

| HU | Componente Angular | Servicio | Endpoint REST | Rol | Tarea |
|---|---|---|---|---|---|
| HU-001 | `features/auth/login` + `core/auth/*` | `AuthService` | `POST /api/auth/login` | Todos | E0-T5, E0-T7 |
| HU-002 | `features/tickets/ticket-form` | `TicketService` | `POST /api/tickets` | Solicitante | E2-T3 |
| HU-003 | `features/tickets/ticket-list` | `TicketService` | `GET /api/tickets` | Técnico, Coordinador | E2-T2 |
| HU-004 | `features/tickets/ticket-detail` | `TicketService` | `GET /api/tickets/{id}` | Según permisos | E2-T4 |
| HU-005 | `features/tickets/ticket-assign` | `TicketService` | `PUT /api/tickets/{id}/asignacion` | Coordinador | E2-T4 |
| HU-006 | `features/tickets/ticket-status` | `TicketService` | `PATCH /api/tickets/{id}/estado` | Técnico | E2-T4, E2-T5 |
| HU-007 | `features/tickets/bitacora` | `BitacoraService` | `GET`/`POST /api/tickets/{id}/bitacora` | Técnico | E2-T6 |
| HU-008 | `features/catalogs/catalog-admin` | `CatalogService` | CRUD `/api/categorias`, `/api/prioridades`, `/api/estados` | Administrador | E3-T1 |
| HU-009 | `features/dashboard/dashboard` | `ReportService` | `GET /api/reportes/indicadores` | Coordinador | E4-T1..T3 |
| HU-010 | `features/tickets/ticket-detail` (acción Reabrir) | `TicketService` | `POST /api/tickets/{id}/reapertura` | Solicitante | E2-T4 |
| HU-011 | `features/users/user-admin` | `UserService` | CRUD `/api/usuarios` | Administrador | E3-T2 |
| HU-012 | `features/tickets/ticket-list` (paginador) | `TicketService` | `GET /api/tickets?page&size&sort` | Según rol | E1-T2, E2-T2 |

---

## 6. Estados de interfaz y manejo de errores (Tabla 3 del doc)

| Código | Situación | Comportamiento en el frontend | Dónde se implementa |
| :---: | --- | --- | --- |
| 200/201 | Operación exitosa | Se actualiza la vista y se muestra confirmación (`MatSnackBar`) | `error-interceptor` (no interviene) |
| 400 | Datos inválidos | Errores de validación **junto a cada campo** | `ApiError.errors` + `form.setErrors` |
| 401 | Token ausente/inválido/vencido | Cierra la sesión y redirige a `/login` | `error-interceptor` |
| 403 | Rol sin permiso | Mensaje de acceso denegado | `error-interceptor` + página `/403` |
| 404 | Recurso inexistente | Estado de error con opción "Volver al listado" | `error-state` |
| 409 | Transición no permitida / conflicto | Mensaje de la regla de negocio incumplida, **sin** mutar la vista | `error-interceptor` (E2-T5) |
| 5xx | Error del servidor | Mensaje genérico con opción **Reintentar** | `error-state` |

**Estados obligatorios en listado y detalle (CP-016):** `loading-state` (spinner + texto),
`empty-state` (mensaje contextual + acción: "Nuevo ticket" / "Limpiar filtros"), `error-state`
(mensaje + botón *Reintentar* que re-dispara la consulta).

---

## 7. Estrategia de pruebas

### 7.1 Unitarias (Angular) — Vitest

| Suite | Qué cubre | Tarea |
|---|---|---|
| `auth-service.spec.ts` | login guarda token+usuario, logout, `hasRole` | E0-T5 |
| `auth-interceptor.spec.ts` | cabecera `Authorization` presente/ausente (ya existe) | — |
| `error-interceptor.spec.ts` | un test por cada código de la Tabla 3 | E0-T6 |
| `role-guard.spec.ts` / `auth-guard.spec.ts` | permite / deniega / redirige | E0-T5 |
| `api-service.spec.ts` | URL base, params, verbos (incl. `patch`) | E0-T4 |
| `ticket-service.spec.ts` | una prueba por endpoint (filtros, paginación, asignar, estado, reabrir, bitácora) | E2-T1 |
| `catalog-service.spec.ts`, `user-service.spec.ts`, `report-service.spec.ts` | CRUD y consulta de indicadores | E3-T1, E3-T2, E4-T1 |
| `ticket-form.spec.ts` | CP-003: botón deshabilitado + errores por campo | E2-T3 |
| `ticket-list.spec.ts` | CP-016: carga / vacío / error; filtros + paginación | E2-T2 |
| `ticket-detail.spec.ts` | CP-017: bitácora cronológica; acción reabrir | E2-T4 |
| `dashboard.spec.ts` | CP-019: KPIs reflejan la respuesta del backend | E4-T1 |
| `catalog-admin.spec.ts` | CP-018: la categoría creada aparece en el formulario | E3-T1 |

**Objetivo: ≥ 95 % de cobertura de líneas** sobre los módulos desarrollados (Tabla 5 y Tabla 10).

### 7.2 Integración / API — Postman

Colección `siget` con carpetas por historia y **tests** que verifican código HTTP y esquema:

| ID | Escenario | Assertion |
|---|---|---|
| CP-002 | Listado sin token JWT válido | `401` + excepción controlada |
| CP-012 | Login con credenciales válidas / inválidas | `200` + token / `401` |
| CP-013 | Solicitante consulta ticket de otro usuario | `403` |
| CP-014 | Filtros + paginación + ordenamiento | Sólo los registros que cumplen; metadatos de página correctos |
| CP-015 | Cambio de estado no permitido | `409` y el estado del ticket **no** cambia |

### 7.3 Manuales (Tabla 9)

PM-01 a PM-08 tal como están en el documento, ejecutados con la app integrada en Docker y un
usuario por rol. Los roles de prueba se crean por `docker compose` con un script de seed.

### 7.4 Calidad de código

SonarQube con `sonar-project.properties` + `sonarjs` en ESLint. Meta: Quality Gate aprobado,
0 bugs, 0 vulnerabilidades, hotspots revisados al 100 %, duplicación < 3 %.

---

## 8. Entrega y despliegue

**Desarrollo:** `ng serve` (4200) → proxy `/api` → `localhost:8080`. Sin CORS.

**Producción (Docker):**

```
docker compose up --build
   postgres  5432
   backend   8080   (Spring Boot)
   frontend  4200:80 (nginx:alpine, sirve dist/ y hace proxy de /api → backend:8080)
```

`nginx.conf` clave:

```nginx
location /api { proxy_pass http://backend:8080; }
location /     { try_files $uri $uri/ /index.html; }   # soporte de rutas lazy de Angular
```

En `environment.ts` (producción) `apiUrl` sigue siendo `/api` → mismo origen, **no se requiere CORS**
(igual que en §5.1.3 del documento).

---

## 9. Cronograma (3 sprints, alineado al capítulo I)

| Sprint | Semanas | Historias | En el frontend |
|---|---|---|---|
| **Sprint 1** | 1-2 | HU-001, HU-002, HU-011 | E0 (fundamentos) + E1 (`shared/`, layout por rol, backend simulado) + E2-T3 (`ticket-form`) + E3-T2 (`user-admin`) |
| **Sprint 2** | 3-4 | HU-003, HU-004, HU-005, HU-006, HU-007, HU-010 | E2 completo (`ticket-list`, `ticket-detail`, `ticket-assign`, `ticket-status`, `bitacora`, reapertura) |
| **Sprint 3** | 5-6 | HU-008, HU-009, HU-012 | E3-T1 (catálogos) + E4 (tablero) + E5 (calidad, CI, Docker, evidencia) |

**Dependencias críticas (bloqueos):**
1. **E0-T1 (contrato)** bloquea todo lo demás: sin OpenAPI/Postman el backend no fija respuestas y
   el frontend no puede tipar los modelos (E1-T3).
2. **E0-T3 (Tailwind + Material)** bloquea la maquetación de cualquier pantalla nueva.
3. **E5-T1 (cobertura)** cierra el Sprint 3; los umbrales se fijan **altos desde el Sprint 1**
   (tests accompany a cada feature) para no acumular deuda.

---

## 10. Checklist de entregables del Capítulo 3

- [ ] `FrontEnd/README.md` actualizado (estructura, rutas, scripts, contrato de API, credenciales de prueba)- [ ] `postman/openapi/siget.yaml` + `postman/collections/siget.postman_collection.json` versionados
- [ ] `Frontend/Dockerfile` + `nginx.conf` + `docker-compose.yml` en la raíz
- [ ] `eslint.config.js` + `sonar-project.properties` + workflow de CI
- [ ] **Tabla 2** del doc completada (ya refleja este plan) y §5.1.1 actualizado con la estructura real
- [ ] **Tabla 4**: 10 figuras de SIGET en ejecución (con backend real)
- [ ] **Tablas 6-9**: resultados `[Completar]` → valores reales
- [ ] **Tabla 10**: cobertura por módulo (Servicios y guards / Componentes de features) ≥ 95 %
- [ ] **Tabla 11**: resultados de SonarQube + captura del panel
- [ ] **Tablas 12 y 13**: consolidado de aceptación y registro de defectos D-01..D-0n
- [ ] Correcciones de typos del enunciado aplicadas (§2.3)

---

## 11. Riesgos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| El backend no existe todavía | Alto | Contrato primero (E0-T1) + mock de Postman para develops frontend en paralelo |
| Material rompe el diseño actual o los budgets de bundle | Medio | Tema M3 mapeado a variables existentes; E5-T5 verifica budgets; todo lazy |
| `coverageThresholds` al 95 % demasiado estricto al principio | Medio | Los tests se escriben junto al componente (no al final); se mide desde el Sprint 1 |
| El interceptor 401 + guard pueden producir bucles de redirección | Medio | Regla: 401 → limpiar sesión → `/login` con `returnUrl`; `authGuard` idempotente |
| Cambios de contrato durante la integración | Medio | OpenAPI versionado + colección Postman como fuente de verdad; cambios se actualizan en ambos |
| Los mockups del doc son de otro producto | Bajo | E0-T2: rebranding completo antes de capturar evidencia |

---

## 12. Primer paso inmediato

1. Acordar y versionar el contrato de API (E0-T1) — es la dependencia que desbloquea a los dos equipos.
2. Instalar Tailwind v4 + Angular Material y aplicar el tema (E0-T3).
3. Cerrar la sesión con roles + `RoleGuard` (E0-T5, E0-T6) — sin esto, ninguna pantalla con
   permisos puede cerrarse.
4. Re-branding a SIGET (E0-T2), para que toda evidencia capturada desde el primer día sea la definitiva.
