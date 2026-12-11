# PLAN.md — Frontend SIGET (Sistema de Gestión de Tickets de Soporte Técnico)

> Alcance de este documento: **lógica de frontend, páginas, módulos, inputs, validaciones, flujos y experiencia de usuario (UX)**.
> Fuera de alcance: código, estilos visuales finos, backend, infraestructura.
> Stack de referencia (del enunciado): Angular + Angular Material, formularios reactivos, HttpClient, JWT, consumo de API REST de Spring Boot.

---

## 1. Resumen del producto (desde el frontend)

SIGET reemplaza hojas de cálculo y documentos de texto por **una sola fuente de verdad** para tickets. Lo que el frontend debe lograr:

| Problema actual | Qué debe resolver la interfaz |
|---|---|
| Estado del ticket desactualizado | Un único lugar donde ver y cambiar el estado, con reglas de transición visibles. |
| Sin responsable claro | Asignación explícita visible en listado y detalle. |
| Historial disperso | Línea de tiempo (bitácora) cronológica, inmutable, con autor, fecha y hora. |
| SLA no verificable | Indicadores de SLA por ticket (primera respuesta / resolución) y tablero global. |
| Reportes manuales | Tablero de indicadores alimentado por el backend. |
| Solicitante sin información | El solicitante puede ver el estado real y el historial de **sus** tickets. |

**Roles:** Solicitante · Técnico · Coordinador · Administrador.
**Estados del ticket:** Nuevo · En análisis · En atención · En espera de terceros · Resuelto · Cerrado · Reabierto.

---

## 2. Principios de UX

1. **Cada rol ve solo lo suyo.** El menú, los botones y las rutas se adaptan al rol. Lo que no puede hacer no aparece (o aparece deshabilitado con explicación si ayuda a entender la regla).
2. **El estado siempre es visible y entendible.** Chips de estado y prioridad consistentes en listado, detalle y tablero. Nunca depender solo del color: color + texto + icono.
3. **Nunca una pantalla en blanco.** Toda vista de datos contempla **cargando, vacío y error** (objetivo explícito del enunciado y CP-016).
4. **Errores de negocio en lenguaje humano.** El usuario nunca ve un error técnico; ve qué regla se incumplió y qué hacer.
5. **Validación inmediata, no punitiva.** Se valida al salir del campo (touched) y al enviar; el botón de envío permanece deshabilitado mientras el formulario sea inválido (CP-003).
6. **Acciones destructivas o irreversibles piden confirmación** (desactivar usuario, cerrar ticket, reasignar).
7. **El historial no se edita ni se borra.** La interfaz no ofrece editar/eliminar en la bitácora.
8. **El contexto no se pierde.** Filtros, orden y página del listado viven en la URL (query params): volver desde el detalle regresa al mismo listado.
9. **Desktop-first, usable en móvil.** Las tablas se transforman en tarjetas en pantallas angostas.
10. **Accesible por defecto.** Labels asociados, foco visible, navegación por teclado, mensajes de error con `aria-live`.

---

## 3. Roles y permisos (matriz de acceso de la interfaz)

| Capacidad | Solicitante | Técnico | Coordinador | Administrador |
|---|:---:|:---:|:---:|:---:|
| Iniciar sesión / cerrar sesión | ✅ | ✅ | ✅ | ✅ |
| Registrar ticket (HU-002) | ✅ | — | — | — |
| Ver listado de tickets (HU-003) | Solo los propios | Asignados a él (por defecto) | Todos | *Ver pregunta abierta Q6* |
| Ver detalle (HU-004) | Solo propios | Asignados / los que tenga permiso | Todos | *Q6* |
| Asignar / reasignar (HU-005) | — | — | ✅ | — |
| Cambiar estado (HU-006) | — | ✅ (los suyos) | ✅ | — |
| Registrar avance en bitácora (HU-007) | *Q5* | ✅ | ✅ | — |
| Reabrir ticket (HU-010) | ✅ (solo propios) | — | — | — |
| Tablero de indicadores (HU-009) | — | — | ✅ | *Q6* |
| Catálogos (HU-008) | — | — | — | ✅ |
| Usuarios y roles (HU-011) | — | — | — | ✅ |

> La interfaz **oculta** lo que no corresponde, pero **la fuente de verdad es el backend** (responde 403). El frontend debe manejar el 403 aunque la UI ya lo haya filtrado.

---

## 4. Mapa del sitio y rutas

| Ruta | Página | HU | Acceso | Guard |
|---|---|---|---|---|
| `/login` | Inicio de sesión | HU-001 | Público (si hay sesión, redirige) | `GuestGuard` |
| `/tickets` | Listado de tickets | HU-003, HU-012 | Todos los roles autenticados (según alcance de la sección 3) | `AuthGuard` |
| `/tickets/nuevo` | Registro de ticket | HU-002 | Solicitante | `AuthGuard` + `RoleGuard` |
| `/tickets/:id` | Detalle + bitácora + acciones | HU-004, 005, 006, 007, 010 | Según permisos sobre ese ticket | `AuthGuard` |
| `/dashboard` | Tablero de indicadores | HU-009 | Coordinador | `AuthGuard` + `RoleGuard` |
| `/admin/catalogos` | Categorías / Prioridades / Estados | HU-008 | Administrador | `AuthGuard` + `RoleGuard` |
| `/admin/usuarios` | Gestión de usuarios y roles | HU-011 | Administrador | `AuthGuard` + `RoleGuard` |
| `/403` | Acceso denegado | — | Autenticados | — |
| `/404` y `**` | No encontrado | — | Todos | — |
| `/` | Redirección según rol (ver 5.2) | — | — | — |

**Aterrizaje tras login según rol**

| Rol | Destino |
|---|---|
| Solicitante | `/tickets` (vista "Mis tickets") |
| Técnico | `/tickets` (vista "Asignados a mí") |
| Coordinador | `/dashboard` |
| Administrador | `/admin/usuarios` |

Si el usuario llegó a una URL protegida sin sesión, tras iniciar sesión vuelve a esa URL (`returnUrl`), siempre que su rol la permita.

---

## 5. Estructura de navegación (shell de la aplicación)

### 5.1 Layout global
```
┌────────────────────────────────────────────────────────────┐
│ SIGET                                   [Nombre · Rol ▾]   │  ← barra superior
├──────────────┬─────────────────────────────────────────────┤
│ Menú lateral │   Título de página + breadcrumb             │
│ (según rol)  │   ─────────────────────────────────────     │
│              │   Contenido                                 │
│              │                                             │
└──────────────┴─────────────────────────────────────────────┘
```
- **Barra superior:** nombre del producto "SIGET", menú de usuario (nombre, rol, *Cerrar sesión*).
- **Menú lateral** (colapsable en móvil → menú hamburguesa).
- **Notificaciones de feedback:** snackbar para éxito/errores leves; diálogo/inline para errores de negocio.

> ⚠️ Los prototipos del enunciado dicen "SISTEMA DE GESTION DE CITAS". Debe corregirse a **SIGET / Sistema de Gestión de Tickets**.

### 5.2 Menú por rol

| Rol | Opciones |
|---|---|
| Solicitante | Mis tickets · Nuevo ticket |
| Técnico | Mis tickets asignados (listado) |
| Coordinador | Dashboard · Todos los tickets |
| Administrador | Usuarios · Catálogos |

---

## 6. Comportamientos transversales

### 6.1 Estados de UI obligatorios (toda vista de datos)

| Estado | Qué se muestra | Acción disponible |
|---|---|---|
| Cargando | Skeleton o spinner (nunca la tabla vacía) | — |
| Vacío (sin datos) | Mensaje + ilustración/icono simple, texto claro | CTA contextual (ej. "Registrar ticket") |
| Vacío por filtros | "Ningún ticket coincide con los filtros" | Botón **Limpiar filtros** |
| Error | Mensaje amigable + causa breve | **Reintentar** / Volver |
| Éxito | Datos o confirmación | — |

### 6.2 Manejo de respuestas del backend (Tabla 3 del enunciado, ampliada)

| HTTP | Situación | Comportamiento en UI |
|---|---|---|
| 200 / 201 | OK | Actualizar vista + snackbar de confirmación. |
| 400 | Validación | Mostrar errores junto a cada campo (mapear `campo → control`). |
| 401 | Token ausente/vencido | Limpiar sesión, redirigir a `/login` con mensaje "Tu sesión expiró". Guardar `returnUrl`. |
| 403 | Sin permiso | Mensaje de acceso denegado; si es navegación → `/403`. |
| 404 | No existe | Estado de error con botón **Volver al listado**. |
| 409 | Transición inválida / conflicto (ej. correo duplicado, concurrencia) | Mostrar el **mensaje de la regla de negocio** devuelto por el backend; refrescar el recurso si el conflicto es de estado desactualizado. |
| 5xx / red | Falla del servidor | Mensaje genérico + **Reintentar**. |

> Excepción clave: en el **login**, un 401 significa *credenciales incorrectas* (no "sesión expirada"). El interceptor no debe redirigir en ese caso.

### 6.3 Reglas generales de formularios
- Formularios reactivos, validación en cliente **y** el backend vuelve a validar.
- Campos con `*` obligatorios; mensaje de error debajo del campo, específico ("Ingresa al menos 10 caracteres").
- Contador de caracteres en textos largos.
- Botón de envío: deshabilitado si el formulario es inválido o hay una petición en curso (previene doble envío) y muestra spinner.
- Protección de cambios sin guardar (`canDeactivate`) en formularios largos.
- Espacios al inicio/fin se recortan (`trim`) antes de validar longitud mínima.

### 6.4 Sesión
- El token JWT se guarda en el cliente y se adjunta a cada petición (interceptor).
- Al detectar token vencido (401) → cierre de sesión limpio.
- Cerrar sesión limpia el estado en memoria (tickets, usuario) además del token.
- Si el usuario abre `/login` estando autenticado → redirige a su destino por rol.

### 6.5 Fechas, tiempos y formato
- Fechas en zona horaria local del usuario, formato legible (ej. `11 dic 2026, 16:20`), con tooltip de fecha completa.
- Duraciones de SLA y tiempos promedio como `2 h 15 min`, `1 d 4 h`.
- Códigos de ticket mostrados tal como los entrega el backend (correlativo único) con tipografía monoespaciada para fácil lectura.

---

## 7. Módulos y páginas (especificación funcional)

### 7.1 Autenticación — `/login` (HU-001)

**Objetivo:** ingresar con credenciales y acceder según rol.

**Inputs**

| Campo | Tipo | Obligatorio | Validaciones | Mensaje |
|---|---|:---:|---|---|
| Correo electrónico | email | ✅ | Formato de correo | "Ingresa un correo válido" |
| Contraseña | password (con mostrar/ocultar) | ✅ | No vacío | "Ingresa tu contraseña" |

**Elementos de UX**
- Botón **Ingresar** deshabilitado hasta que el formulario sea válido; muestra spinner mientras autentica.
- `Enter` envía el formulario; autofoco en correo.
- Enlace "¿Olvidaste tu contraseña?" (aparece en el prototipo, **no tiene HU**): propuesta → abre un mensaje "Contacta al administrador para restablecerla". Ver Q7.

**Lógica**
1. Enviar credenciales → recibir token + datos de usuario (id, nombre, rol).
2. Guardar sesión → redirigir según rol o `returnUrl`.

**Casos y mensajes**

| Caso | Respuesta | UI |
|---|---|---|
| Credenciales válidas | 200 + token | Redirección por rol. |
| Credenciales inválidas | 401 | Mensaje genérico "Correo o contraseña incorrectos" (no revelar cuál). Mantener correo, limpiar contraseña, foco en contraseña. |
| Usuario desactivado | 401/403 | "Tu cuenta está desactivada. Contacta al administrador." |
| Error de red/5xx | — | "No pudimos conectar. Intenta nuevamente." |

---

### 7.2 Registro de ticket — `/tickets/nuevo` (HU-002)

**Rol:** Solicitante. **Objetivo:** registrar una incidencia que quede formalmente registrada.

**Inputs** (según prototipo + historia)

| Campo | Tipo | Obligatorio | Validaciones propuestas | Fuente de datos |
|---|---|:---:|---|---|
| Título | texto corto | ✅ | 5–100 caracteres, no solo espacios | — |
| Descripción | texto largo (textarea) | ✅ | 10–2000 caracteres, contador visible | — |
| Categoría | select | ✅ | Debe elegirse una | Catálogo de categorías **activas** |
| Prioridad | select | ✅ | Debe elegirse una | Catálogo de prioridades **activas** |

> Los valores de longitud son propuesta; deben alinearse con las validaciones del backend (Q11).

**Elementos de UX**
- Al elegir **prioridad**, mostrar ayuda: "Tiempo de primera respuesta: X · Resolución: Y" (datos de la prioridad) para que el solicitante entienda el compromiso.
- Botón **Enviar** deshabilitado mientras haya campos obligatorios vacíos (CP-003); al tocar un campo vacío, mostrar el error visual.
- Botón **Cancelar** (el prototipo muestra una "X"): vuelve al listado; si hay cambios, pide confirmación.
- Carga de catálogos con estado de carga; si fallan, mostrar error con **Reintentar** y deshabilitar el envío.

**Resultado exitoso**
- Snackbar: "Ticket **{código}** registrado".
- Redirección al detalle del ticket creado (o al listado con el nuevo ticket resaltado). Estado inicial: **Nuevo**.

**Errores**
- 400 → errores por campo.
- 5xx → mensaje genérico, **conservar lo escrito** en el formulario.

---

### 7.3 Listado de tickets — `/tickets` (HU-003 + HU-012)

**Rol:** todos (con alcance distinto). **Objetivo:** saber qué casos hay pendientes.

**Estructura de pantalla**
```
TICKETS                                         [ + Nuevo ticket ]  ← solo solicitante
Estado [▾]  Prioridad [▾]  Técnico [▾]  Fecha [desde – hasta]  [Limpiar]
┌────────┬──────────────┬─────────┬───────────┬──────────┬────────┬──────┐
│ Código │ Título       │ Estado  │ Prioridad │ Técnico  │ Fecha  │ Ver  │
├────────┼──────────────┼─────────┼───────────┼──────────┼────────┼──────┤
│  ...   │              │         │           │          │        │  👁  │
└────────┴──────────────┴─────────┴───────────┴──────────┴────────┴──────┘
Mostrando 1–10 de 87        Filas por página [10 ▾]   ‹ 1 2 3 … ›
```

**Filtros (inputs)**

| Filtro | Tipo | Opciones | Notas |
|---|---|---|---|
| Estado | select (múltiple recomendado) | Estados del catálogo | — |
| Prioridad | select | Prioridades activas | — |
| Técnico | select | Técnicos activos + "Sin asignar" | **Oculto para Solicitante**; para Técnico precargado en "yo" |
| Fecha | rango (desde–hasta) | Calendario | Validar `desde ≤ hasta`; sin fechas futuras. El prototipo muestra un solo campo: se recomienda rango. |
| Búsqueda (opcional) | texto | Código o título | Con *debounce* (~400 ms). Mejora UX; confirmar si el backend la soporta (Q12). |

**Columnas:** Código · Título · Estado (chip) · Prioridad (chip) · Técnico (o "Sin asignar") · Fecha de creación · Acciones (**Ver detalle**). Indicador de **SLA vencido / por vencer** como icono en la fila (si el backend lo entrega).

**Ordenamiento (HU-012):** clic en encabezado de columna (código, estado, prioridad, fecha); indicador de dirección ↑/↓; un solo criterio activo.

**Paginación (HU-012):** tamaño de página 10 / 20 / 50 (por defecto 10); texto "Mostrando X–Y de Z"; navegación primera/anterior/siguiente/última.

**Reglas de interacción**
- Cualquier cambio de **filtro u orden vuelve a la página 1**.
- Filtros + orden + página + tamaño se reflejan en la URL (`?estado=…&page=…&sort=…`) → enlaces compartibles y botón "atrás" funcional.
- Clic en la fila o en **Ver** → `/tickets/:id`; al volver se conserva el estado del listado.
- Filtros aplicados se muestran como **chips removibles** + botón **Limpiar filtros**.
- Para Técnico: filtro "Asignados a mí" activo por defecto (con opción de ver más si su permiso lo permite).
- Para Solicitante: solo "Mis tickets"; sin filtro de técnico; puede filtrar por estado/fecha.

**Estados de UI:** cargando (skeleton de filas) · vacío sin tickets · vacío por filtros · error con Reintentar (CP-016).

**Móvil:** cada fila pasa a tarjeta (código, título, chips de estado y prioridad, fecha).

---

### 7.4 Detalle del ticket — `/tickets/:id` (HU-004, y contenedor de HU-005/006/007/010)

**Objetivo:** conocer el estado real del caso, su historial y ejecutar las acciones permitidas.

**Estructura**
```
← Volver al listado
TCK-000123 · Título del ticket              [Estado ●] [Prioridad ●]
──────────────────────────────────────────────────────────────────────
Descripción                        │ Información
……………………………………………                │ Solicitante: …
                                   │ Categoría: …
Acciones (según rol y estado)      │ Técnico asignado: … / Sin asignar
[Asignar] [Cambiar estado] [Reabrir]│ Creado: …   Última actualización: …
                                   │ SLA primera respuesta: ✔ / ⏱ / ✖
                                   │ SLA resolución: vence en …
──────────────────────────────────────────────────────────────────────
Bitácora (línea de tiempo)                       [ + Agregar avance ]
  ●  12 dic 10:20 · Ana (Técnico) · Cambió estado: Nuevo → En análisis
  ●  12 dic 10:05 · Luis (Coord.) · Asignó a Ana
  ●  12 dic 09:58 · Pedro (Solicitante) · Creó el ticket
```

**Bloques**
1. **Cabecera:** código, título, chips de estado y prioridad.
2. **Información:** solicitante, categoría, técnico asignado (o "Sin asignar"), fechas (creación, primera respuesta, resolución/cierre), **indicadores de SLA**.
3. **Descripción** completa.
4. **Acciones contextuales** (ver 7.5–7.8): solo las que el rol y el estado permiten.
5. **Bitácora / línea de tiempo** (ver 7.7).

**Indicadores de SLA en detalle**
- Primera respuesta: *Cumplido* / *Pendiente (vence en X)* / *Vencido*.
- Resolución: *En plazo (vence en X)* / *Por vencer* / *Vencido* / *Cumplido*.
- Siempre icono + texto (no solo color). El backend debe entregar los valores calculados (Q10).

**Reglas**
- Botones de acción visibles según matriz **rol × estado** (ver 8.3).
- Tras cualquier acción exitosa: **recargar** el ticket y su bitácora para reflejar el nuevo estado (el estado no se actualiza "a ojo" en el cliente).
- Acceso a un ticket ajeno por el solicitante → 403 → pantalla de acceso denegado (CP-013).
- Ticket inexistente → 404 con **Volver al listado**.

**Estados de UI:** cargando (skeleton de cabecera + timeline) · error · 403 · 404.

---

### 7.5 Asignación — diálogo desde el detalle (HU-005)

**Rol:** Coordinador. **Disponible en:** tickets no cerrados.

**Inputs**

| Campo | Tipo | Obligatorio | Validaciones |
|---|---|:---:|---|
| Técnico | select (solo técnicos **activos**) | ✅ | Distinto del actual si es reasignación |
| Motivo / nota | textarea | Opcional en asignación; **recomendado/obligatorio en reasignación** (Q9) | Máx. 500 caracteres |

**UX**
- Muestra el responsable actual ("Actualmente: Ana Torres" o "Sin asignar").
- Título del diálogo cambia: **Asignar ticket** / **Reasignar ticket**.
- Botón **Confirmar** deshabilitado hasta elegir un técnico válido.
- Resultado: snackbar "Ticket asignado a {técnico}", refresco del detalle; la bitácora muestra la asignación con autor y fecha.
- Si el técnico fue desactivado mientras tanto → 400/409 con mensaje y recarga de la lista de técnicos.
- *(Opcional)* Mostrar carga de trabajo del técnico (nº de tickets abiertos) para ayudar a decidir.

---

### 7.6 Cambio de estado — diálogo desde el detalle (HU-006)

**Rol:** Técnico (los suyos) y Coordinador.

**Inputs**

| Campo | Tipo | Obligatorio | Validaciones |
|---|---|:---:|---|
| Nuevo estado | select / lista de opciones | ✅ | Debe ser una transición válida desde el estado actual |
| Comentario | textarea | Según estado destino | Obligatorio para **En espera de terceros** (qué se espera y de quién) y **Resuelto** (resumen de la solución); opcional en el resto. Máx. 1000 caracteres |

**Decisión de diseño — reglas visibles**
- El selector lista **todos** los estados. Los no permitidos desde el estado actual aparecen **deshabilitados con explicación** ("No se puede pasar de Cerrado a En atención"). Si el usuario intenta forzarlo, el botón **Confirmar** permanece deshabilitado y se muestra el mensaje de la regla incumplida. Esto cubre el requisito de evidencia *"mensaje ante transición bloqueada"* (Figura 6, PM-04).
- Aun así, el backend es la autoridad: ante un **409** se muestra el mensaje de la regla y se **refresca el ticket** (puede haber sido modificado por otro usuario).

**Resultado:** snackbar "Estado actualizado a {estado}", refresco de detalle y bitácora (la transición queda registrada automáticamente).

**Confirmación extra:** al pasar a **Cerrado**, pedir confirmación ("Un ticket cerrado solo podrá reabrirlo el solicitante").

---

### 7.7 Bitácora de avances y comentarios — bloque en el detalle (HU-007)

**Objetivo:** historial auditable, cronológico e inmutable.

**Contenido de la línea de tiempo** — cada entrada muestra: **autor (nombre + rol), fecha y hora, tipo de evento y contenido**.

| Tipo de evento | Origen | Representación |
|---|---|---|
| Creación del ticket | Automático | Icono "+" · "Creó el ticket" |
| Comentario / avance | Manual | Icono de mensaje + texto |
| Cambio de estado | Automático | "Estado: *Nuevo* → *En análisis*" (+ comentario si lo hubo) |
| Asignación / reasignación | Automático | "Asignado a *Ana Torres*" / "Reasignado de X a Y" |
| Reapertura | Automático | "Reabierto" + motivo |

**Formulario "Agregar avance"** (Técnico/Coordinador; solicitante según Q5)

| Campo | Tipo | Obligatorio | Validaciones |
|---|---|:---:|---|
| Comentario | textarea | ✅ | 1–1000 caracteres, no solo espacios; contador |

**UX**
- Orden **cronológico** (CP-017). Recomendado: más antiguo arriba → reciente abajo, con scroll automático al último evento al abrir y tras agregar; alternativa configurable con un toggle "Más recientes primero".
- Tras publicar, la nueva entrada aparece sin recargar la página.
- **Sin editar ni eliminar** entradas; distinguir visualmente eventos automáticos (sistema) de comentarios humanos.
- Si no hay intervenciones aparte de la creación → mensaje "Aún no hay avances registrados".
- Deshabilitar la publicación en tickets **Cerrado** salvo que se decida lo contrario (Q8).

---

### 7.8 Reapertura — acción en el detalle (HU-010)

**Rol:** Solicitante (solo tickets propios). **Visible cuando:** el ticket está en un estado elegible (propuesta: **Resuelto** o **Cerrado**; ver Q3).

**Inputs**

| Campo | Tipo | Obligatorio | Validaciones |
|---|---|:---:|---|
| Motivo de reapertura | textarea | ✅ | 10–500 caracteres |

**UX**
- Botón **Reabrir ticket** → diálogo con motivo y advertencia "El ticket volverá a ser atendido por soporte".
- Si no es elegible: el botón no aparece (o aparece deshabilitado con tooltip "Solo se puede reabrir un ticket resuelto o cerrado").
- Resultado: snackbar, estado pasa a **Reabierto**, aparece el evento en la bitácora (CP-008, PM-06).
- Error 409 (estado no elegible por cambio concurrente) → mensaje de regla + refresco.

---

### 7.9 Tablero de indicadores — `/dashboard` (HU-009)

**Rol:** Coordinador. **Objetivo:** medir desempeño y cumplimiento de SLA.

**Filtros**

| Filtro | Tipo | Notas |
|---|---|---|
| Rango de fechas | desde–hasta + atajos (Hoy, 7 días, 30 días, Mes actual, Personalizado) | `desde ≤ hasta`; sin fechas futuras; por defecto "Últimos 30 días" |

**Contenido**

| Bloque | Dato | Visual sugerido |
|---|---|---|
| KPIs rápidos | Total de tickets en el período · Abiertos · Vencidos de SLA | Tarjetas |
| Tickets por estado | Conteo por cada estado | Dona o barras |
| Tickets por prioridad | Conteo por prioridad | Barras |
| Tickets por técnico | Conteo por técnico (incluye "Sin asignar") | Barras horizontales |
| Tiempo promedio de primera respuesta | Duración formateada | Tarjeta (con comparación vs. meta si se dispone) |
| Tiempo promedio de resolución | Duración formateada | Tarjeta |
| Cumplimiento de SLA | % cumplido vs. % vencido | Medidor o barra apilada |

**UX**
- Cada gráfico incluye **tabla/lectura alternativa** accesible (CP-019: los valores deben coincidir con los del backend; no recalcular en el cliente).
- Clic en un segmento (ej. estado "En atención") → navega a `/tickets` con ese filtro aplicado.
- Actualiza al cambiar el rango de fechas (con *debounce* o botón **Aplicar**).
- Estados: cargando (skeleton por tarjeta/gráfico) · vacío ("No hay tickets en el período seleccionado") · error con Reintentar (por bloque, para que un fallo no tumbe todo el tablero).
- Los porcentajes y tiempos se muestran con formato claro (ej. `92,5 %`, `3 h 12 min`).

---

### 7.10 Administración de catálogos — `/admin/catalogos` (HU-008)

**Rol:** Administrador. Pantalla con **3 pestañas**: Categorías · Prioridades · Estados. Cada una es una tabla con búsqueda simple, botón **Nuevo** y acciones por fila (Editar, Activar/Desactivar).

**Categorías**

| Campo | Tipo | Obligatorio | Validaciones |
|---|---|:---:|---|
| Nombre | texto | ✅ | 3–50 caracteres, **único** (409 → "Ya existe una categoría con ese nombre") |
| Descripción | textarea | — | Máx. 200 |
| Activa | switch | — | Por defecto activa |

**Prioridades** (cada prioridad define su SLA)

| Campo | Tipo | Obligatorio | Validaciones |
|---|---|:---:|---|
| Nombre | texto | ✅ | 3–30 caracteres, único |
| Tiempo máx. de primera respuesta | número + unidad (min/h) | ✅ | Entero > 0 |
| Tiempo máx. de resolución | número + unidad (h/d) | ✅ | Entero > 0 y **≥** primera respuesta (error: "La resolución no puede ser menor que la primera respuesta") |
| Activa | switch | — | — |

**Estados**

| Campo | Tipo | Notas |
|---|---|---|
| Nombre | texto | Único |
| Descripción | textarea | Opcional |
| Activo | switch | — |

> Los estados participan en las **reglas de transición**. Recomendación: permitir **renombrar y describir**, pero **no eliminar** estados base ni editar las transiciones desde la UI (fuera de alcance, ver Q4). Mostrar una nota informativa en la pestaña.

**Reglas UX comunes**
- Crear/editar en **diálogo** (modal) con botón **Guardar** deshabilitado si hay errores.
- **Desactivar en lugar de eliminar** cuando el elemento está en uso (409 → "Está en uso por N tickets; puedes desactivarlo"). Confirmación antes de desactivar.
- Los elementos desactivados **no aparecen** en los formularios de registro; sí en filtros/historial (para no perder trazabilidad).
- Criterio CP-018: una categoría creada aparece en el formulario de registro de tickets (invalidar caché de catálogos tras guardar).
- Estados de UI: cargando / vacío ("Aún no hay categorías") / error por pestaña.

---

### 7.11 Gestión de usuarios y roles — `/admin/usuarios` (HU-011)

**Rol:** Administrador.

**Listado:** columnas Nombre · Correo · Rol (chip) · Estado (Activo/Inactivo) · Acciones (Editar, Activar/Desactivar). Búsqueda por nombre/correo, filtros por rol y estado, paginación y orden (mismo patrón de 7.3).

**Formulario crear/editar (diálogo)**

| Campo | Tipo | Obligatorio | Validaciones |
|---|---|:---:|---|
| Nombre(s) y apellido(s) | texto | ✅ | 2–60 caracteres c/u |
| Correo electrónico | email | ✅ | Formato válido; **único** (409/400 → error en el campo: "Este correo ya está registrado", CP-011) |
| Rol | select | ✅ | Solicitante · Técnico · Coordinador · Administrador |
| Contraseña | password | ✅ **solo al crear** | Mín. 8 caracteres con reglas de complejidad acordadas con backend; mostrar/ocultar; indicador de fortaleza |
| Confirmar contraseña | password | ✅ al crear | Debe coincidir |
| Activo | switch | — | Por defecto activo |

**Reglas de protección (UX + backend)**
- El administrador **no puede desactivarse a sí mismo** ni quitarse su propio rol de administrador.
- No permitir dejar al sistema **sin ningún administrador activo**.
- Desactivar → confirmación: "El usuario no podrá iniciar sesión. Su historial se conserva."
- Cambiar el rol de un usuario con tickets abiertos → advertencia informativa.
- Un usuario desactivado desaparece de los selectores de técnicos para asignación.
- Restablecer contraseña: no hay HU; ver Q7.

---

### 7.12 Páginas auxiliares

| Página | Contenido |
|---|---|
| **403 Acceso denegado** | "No tienes permiso para ver esta sección" + botón a su pantalla de inicio. |
| **404 No encontrado** | "No encontramos lo que buscas" + botón a su pantalla de inicio. |
| **Sesión expirada** | Mensaje en `/login`: "Tu sesión expiró, inicia sesión nuevamente". |

---

## 8. Reglas de negocio visibles en la interfaz

### 8.1 Máquina de estados (propuesta)

El enunciado define los 7 estados y exige bloquear transiciones no permitidas, pero **no lista la matriz completa**. Propuesta a validar con el equipo/backend (tabla `transicion` del modelo de datos):

| Desde \ Hacia | En análisis | En atención | En espera de terceros | Resuelto | Cerrado | Reabierto |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| **Nuevo** | ✅ | — | — | — | — | — |
| **En análisis** | — | ✅ | ✅ | — | — | — |
| **En atención** | — | — | ✅ | ✅ | — | — |
| **En espera de terceros** | ✅ | ✅ | — | — | — | — |
| **Resuelto** | — | — | — | — | ✅ | ✅ |
| **Cerrado** | — | ❌ (CP-001) | — | — | — | ✅ |
| **Reabierto** | ✅ | ✅ | — | — | — | — |

- **Fuente de verdad:** el backend. Ideal: que entregue las transiciones permitidas por ticket (Q4) para que el frontend no duplique reglas.
- Fallback: constante tipada en el frontend con esta matriz, cubierta con pruebas unitarias (CP-001, CP-005).
- **Reabierto** se alcanza **solo** mediante la acción de reapertura (7.8), no desde el selector de estado.

### 8.2 Estados y su significado (para tooltips/ayuda)

| Estado | Significado para el usuario |
|---|---|
| Nuevo | Registrado, sin atender |
| En análisis | Un técnico está evaluando el caso |
| En atención | Se está trabajando en la solución |
| En espera de terceros | Bloqueado esperando a un tercero (proveedor, usuario, etc.) |
| Resuelto | Solución aplicada; pendiente de cierre |
| Cerrado | Finalizado |
| Reabierto | Volvió a atención por solicitud del usuario |

### 8.3 Acciones visibles por rol × estado (detalle del ticket)

| Acción | Quién | Estados donde aparece |
|---|---|---|
| Asignar / Reasignar | Coordinador | Todos excepto Cerrado |
| Cambiar estado | Técnico (asignado), Coordinador | Todos excepto Cerrado (y Resuelto solo hacia Cerrado) |
| Agregar avance | Técnico, Coordinador | Todos excepto Cerrado (Q8) |
| Reabrir | Solicitante (dueño) | Resuelto, Cerrado |

### 8.4 Semáforo de SLA (UI)

| Nivel | Condición | Representación |
|---|---|---|
| En plazo | Queda más del ~25 % del tiempo | ✔ verde + texto "En plazo" |
| Por vencer | Queda menos del ~25 % | ⏱ ámbar + "Vence en X" |
| Vencido | Superó el plazo | ✖ rojo + "Vencido hace X" |
| Cumplido | Respondió/resolvió a tiempo | ✔ + "Cumplido" |

> El umbral del 25 % es propuesta de UX; confirmar con el Product Owner (Q10).

---

## 9. Arquitectura de lógica del frontend

Basada en la estructura del enunciado (Tabla 1).

```
src/app/
├── core/
│   ├── auth/            AuthService, sesión (token + usuario), AuthGuard, GuestGuard, RoleGuard
│   ├── interceptors/    JwtInterceptor, ErrorInterceptor (mapa de códigos HTTP → comportamiento)
│   ├── layout/          Shell: barra superior, menú lateral por rol
│   └── config/          Constantes (roles, estados, rutas, matriz de transiciones)
├── shared/
│   ├── ui/              Cargando, Vacío, Error, Chip de estado/prioridad, Indicador SLA,
│   │                    Diálogo de confirmación, Paginador, Selector de rango de fechas
│   ├── models/          Interfaces TypeScript (Ticket, Usuario, Bitácora, Catálogos, Página, Indicadores)
│   ├── pipes/           Formato de duración, fecha relativa
│   └── validators/      Validadores reutilizables (sin solo espacios, rango de fechas, coincidencia de contraseñas)
├── features/
│   ├── auth/login
│   ├── tickets/         ticket-form · ticket-list · ticket-detail · ticket-assign
│   │                    ticket-status · bitacora · ticket-reopen
│   ├── catalogs/        catalog-admin (pestañas categorías / prioridades / estados)
│   ├── users/           user-admin
│   └── dashboard/       dashboard
└── environments/        URL base de la API
```

### 9.1 Servicios por dominio

| Servicio | Responsabilidad |
|---|---|
| `AuthService` | login, logout, token, usuario actual, rol actual, `hasRole()` |
| `TicketService` | crear, listar (filtros/paginación/orden), detalle, asignar, cambiar estado, reabrir |
| `BitacoraService` | listar y crear entradas |
| `CatalogService` | CRUD categorías/prioridades/estados + listados de activos para formularios (con caché e invalidación) |
| `UserService` | CRUD de usuarios, lista de técnicos activos |
| `ReportService` | indicadores por rango de fechas |
| `NotificationService` | snackbar centralizado (éxito/error) |

### 9.2 Manejo de estado
- Estado **local por pantalla** (señales/observables por componente) suficiente para este alcance; sin librería global de estado.
- **Estado global mínimo:** sesión (usuario, rol, token) y catálogos en caché.
- Patrón de carga común por vista: `{ estado: 'cargando' | 'vacio' | 'error' | 'ok', datos, error }`.
- Tras mutaciones (asignar, cambiar estado, comentar, reabrir) → **re-consultar** el recurso, no editarlo localmente.

### 9.3 Principios para alcanzar cobertura ≥ 95 %
- Lógica pura (matriz de transiciones, cálculo del semáforo de SLA, formateo de duraciones, construcción de query params) en **funciones/servicios independientes**, fáciles de testear.
- Componentes "delgados": delegan en servicios; los diálogos reciben datos y devuelven un resultado.
- Componentes compartidos de estado (cargando/vacío/error) reutilizados → se prueban una vez.

---

## 10. Contrato esperado con el backend

**Endpoints ya definidos en el enunciado (Tabla 2)**

| Uso | Método y ruta |
|---|---|
| Login | `POST /api/auth/login` |
| Crear ticket | `POST /api/tickets` |
| Listar (filtros, paginación, orden) | `GET /api/tickets?estado&prioridad&tecnico&fechaDesde&fechaHasta&page&size&sort` |
| Detalle | `GET /api/tickets/{id}` |
| Asignar | `PUT /api/tickets/{id}/asignacion` |
| Cambiar estado | `PATCH /api/tickets/{id}/estado` |
| Bitácora | `GET` / `POST /api/tickets/{id}/bitacora` |
| Reabrir | `POST /api/tickets/{id}/reapertura` |
| Catálogos | CRUD `/api/categorias`, `/api/prioridades`, `/api/estados` |
| Indicadores | `GET /api/reportes/indicadores` |
| Usuarios | CRUD `/api/usuarios` |

**Necesidades adicionales detectadas desde la UX (a coordinar con backend — marcadas como *sugeridas*)**

| Necesidad | Motivo |
|---|---|
| Lista de **técnicos activos** accesible al **Coordinador** (*sugerido*) | El coordinador asigna pero no administra usuarios; `/api/usuarios` es solo Administrador. |
| Catálogos **activos** accesibles al **Solicitante** (*sugerido*) | Llenar categoría/prioridad en el registro sin acceso al CRUD. |
| **Transiciones permitidas** por ticket (*sugerido*) | Evitar duplicar la matriz en el cliente. |
| Campos calculados de **SLA** en el ticket: vencimientos, estado de SLA, tiempo de primera respuesta (*sugerido*) | Mostrar el semáforo sin recalcular en el cliente. |
| Respuesta de listado con: contenido, total de elementos, página, tamaño | Paginación y texto "Mostrando X–Y de Z". |
| Errores con **formato uniforme**: `{ status, mensaje, errores: [{campo, mensaje}] }` | Mapear errores a campos y mostrar el mensaje de regla en 409. |
| `GET /api/reportes/indicadores` con `fechaDesde` y `fechaHasta` | Filtro de fechas del tablero. |

---

## 11. Plan de implementación (alineado a los sprints del enunciado)

### Sprint 1 — Base, acceso y registro (HU-001, HU-002, HU-011)
1. Proyecto Angular + Angular Material + estructura de carpetas + `environments`.
2. Shell/layout, menú por rol, páginas 403/404.
3. `core`: AuthService, interceptores (JWT y errores), guards (Auth, Guest, Role).
4. Componentes compartidos: cargando, vacío, error, diálogo de confirmación, snackbar.
5. **Login** completo (7.1) con redirección por rol y `returnUrl`.
6. **Registro de ticket** (7.2) con validaciones y carga de catálogos.
7. **Gestión de usuarios** (7.11).

### Sprint 2 — Ciclo de vida del ticket (HU-003, 004, 005, 006, 007, 010)
1. **Listado** (7.3) con filtros, URL sincronizada, estados de UI. *(Paginación y orden entran aquí como parte del mismo componente; HU-012 se cierra en Sprint 3.)*
2. **Detalle** (7.4) con cabecera, información y SLA.
3. **Bitácora** (7.7): línea de tiempo + formulario de avance.
4. **Asignación** (7.5).
5. **Cambio de estado** con reglas visibles (7.6, 8.1).
6. **Reapertura** (7.8).

### Sprint 3 — Configuración, indicadores y cierre (HU-008, HU-009, HU-012)
1. **Catálogos** (7.10).
2. **Tablero de indicadores** (7.9).
3. **Paginación y ordenamiento**: integración final con filtros y backend (HU-012).
4. Pulido de UX: responsive, accesibilidad, mensajes de error, estados vacíos.
5. Pruebas finales, cobertura y SonarQube.

---

## 12. Criterios de aceptación de UX y pruebas asociadas

| ID | Pantalla | Qué debe cumplirse | Prueba |
|---|---|---|---|
| CP-003 | Registro | Con campos obligatorios vacíos, el botón Enviar queda deshabilitado y aparecen alertas visuales | Funcional Angular |
| CP-016 | Listado | Muestra correctamente cargando, vacío y error | Funcional Angular |
| CP-017 | Detalle | Historial en orden cronológico con autor, fecha y hora | Funcional Angular |
| CP-018 | Catálogos | Categoría creada aparece en el formulario de registro | Funcional Angular |
| CP-019 | Dashboard | Totales y porcentajes coinciden con los del backend | Funcional Angular |
| PM-01 | Login | Cada rol ve únicamente las opciones de su rol | Manual |
| PM-02 | Registro | Ticket con código correlativo y estado "Nuevo" | Manual |
| PM-03 | Asignación | El técnico ve el ticket asignado; la bitácora lo registra | Manual |
| PM-04 | Estados | Transiciones válidas se aplican; la inválida se bloquea con mensaje | Manual |
| PM-05 | Bitácora | Avances aparecen en la línea de tiempo | Manual |
| PM-06 | Reapertura | El ticket pasa a "Reabierto" y queda registrado | Manual |
| PM-07 | Listado | Filtrar, ordenar y paginar da los resultados correctos | Manual |
| PM-08 | Admin | Catálogos y usuarios se reflejan; indicadores consistentes | Manual |

**Pruebas unitarias adicionales sugeridas (frontend):** guards por rol, interceptor de errores (cada código HTTP), matriz de transiciones, semáforo de SLA, formateo de duraciones, validadores personalizados, sincronización filtros ↔ URL.

**Evidencias (Figuras 1–10 del enunciado):** planificar datos de prueba para capturar: login por rol, formulario con validaciones, listado filtrado/paginado, detalle con historial, asignación, **transición bloqueada**, catálogos, dashboard, reapertura, usuarios.

---

## 13. Supuestos, inconsistencias del enunciado y preguntas abiertas

**Inconsistencias detectadas**
- **HU-012** (Paginación y ordenamiento) tiene en el Product Backlog la **descripción copiada de HU-011** (usuarios). Se asumió que su alcance real es paginación y ordenamiento de listados, según su Sprint Backlog.
- Los **prototipos** muestran el título "Sistema de gestión de **citas**"; debe ser SIGET.
- **HU-010** dice reabrir un ticket "cerrado sin haber sido resuelto", pero el flujo define el estado *Resuelto* y *Cerrado* por separado.
- **HU-003** menciona solo técnico/coordinador, pero el solicitante necesita ver el estado de sus tickets (objetivo del proyecto) y CP-013 asume que consulta los propios.

**Preguntas abiertas para el equipo / Product Owner**

| # | Pregunta | Propuesta adoptada en este plan |
|---|---|---|
| Q1 | ¿El solicitante tiene un listado propio ("Mis tickets")? | Sí, mismo componente con alcance restringido |
| Q2 | ¿El solicitante elige la prioridad al registrar o la define el coordinador? | La elige (como en el prototipo y HU-002) |
| Q3 | ¿Desde qué estados se puede reabrir y existe plazo máximo? | Desde Resuelto y Cerrado, sin plazo (definir) |
| Q4 | Matriz de transiciones definitiva y ¿quién puede pasar a Cerrado? | Matriz de 8.1; Técnico/Coordinador cierran |
| Q5 | ¿El solicitante puede comentar en la bitácora? ¿hay comentarios internos ocultos al solicitante? | Solo Técnico/Coordinador comentan; todo visible al solicitante |
| Q6 | ¿El Administrador ve tickets y dashboard? | No; solo usuarios y catálogos |
| Q7 | ¿Recuperación de contraseña? No hay HU | Mensaje "Contacta al administrador" |
| Q8 | ¿Se pueden agregar comentarios en un ticket Cerrado? | No |
| Q9 | ¿El motivo es obligatorio al reasignar? | Obligatorio al reasignar, opcional al asignar |
| Q10 | ¿Cómo se informa el SLA (campos calculados) y qué umbral marca "por vencer"? | Backend entrega valores calculados; umbral 25 % |
| Q11 | Límites exactos de longitud y reglas de contraseña | Los de las tablas de este plan; alinear con backend |
| Q12 | ¿El listado soporta búsqueda de texto (código/título)? | Opcional; se activa solo si el backend la ofrece |
| — | Notificaciones por correo al solicitante | Fuera de alcance (no hay HU) |
| — | Adjuntos en tickets | Fuera de alcance (no hay HU) |

---

## 14. Checklist de calidad por pantalla (Definition of Done UX)

- [ ] Ruta protegida con el guard y rol correctos.
- [ ] Estados cargando / vacío / error implementados.
- [ ] Validaciones de cada input con mensajes específicos.
- [ ] Botón principal deshabilitado si el formulario es inválido o hay petición en curso.
- [ ] Manejo de 400, 401, 403, 404, 409 y 5xx según la tabla 6.2.
- [ ] Confirmación en acciones destructivas o irreversibles.
- [ ] Feedback de éxito (snackbar) y refresco de datos tras mutaciones.
- [ ] Responsive (tabla → tarjetas en móvil).
- [ ] Accesibilidad: labels, foco, teclado, no depender solo del color.
- [ ] Pruebas unitarias/funcionales asociadas y evidencia (captura) registrada.
