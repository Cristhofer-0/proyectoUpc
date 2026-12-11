# Mock del backend — decisiones de diseño

> **Estado:** decisión de arquitectura del Lote 3.
> **Problema:** el backend Spring Boot **no existe todavía** (`Backend/` sólo tiene el README).
> **Requisito del usuario:** "aún no tenemos backend pero la lógica debe funcionar como está
> declarado en el `.md`".

## Diagnóstico

Sin backend, el frontend no puede verificar nada de lo que exige el enunciado:

| Exigencia | Sin backend | Con mock |
|---|---|---|
| CP-003 — botón deshabilitado y validaciones | ✅ verificable | ✅ verificable |
| CP-016 — estados carga/vacío/error | ❌ sólo se ve "cargando" eternamente | ✅ los tres estados |
| CP-017 — bitácora cronológica | ❌ pantalla vacía | ✅ con datos |
| CP-019 — indicadores coinciden con el backend | ❌ | ✅ contra el mock |
| PM-01 — cada rol ve sólo sus opciones | ❌ no hay usuarios | ✅ 4 usuarios reales |
| PM-04 — transición inválida se bloquea con mensaje | ❌ | ✅ 409 real del mock |
| Figuras 1-10 del capítulo 3 | ❌ capturas vacías | ✅ capturas con contenido |

Además, sin datos no hay forma de **demostrar** el sistema ante el docente: el capítulo 3 exige
10 figuras de la aplicación en ejecución.

## Decisión: backend simulado en el navegador, aislado del código de producción

Se implementa un **mock de la API REST** que intercepta las peticiones `/api/**` y responde con
datos en memoria, **reproduciendo las reglas de negocio reales** del enunciado.

### Ubicación

```
src/app/core/mock/
├── mock-api.interceptor.ts   intercepta /api/** y enruta al router del mock
├── mock-router.ts            resuelve método + ruta -> handler
├── mock-db.ts                estado en memoria (tickets, usuarios, catálogos, bitácora)
├── mock-seed.ts              datos iniciales (4 usuarios, catálogos, tickets de ejemplo)
├── mock-rules.ts             reglas de negocio: transiciones, SLA, reapertura, permisos
└── mock-*.spec.ts            tests de las reglas
```

### Cómo se activa

- `environment.development.ts` → `useMockApi: true`
- `environment.ts` (producción) → `useMockApi: false`
- El interceptor del mock se registra **sólo** si `environment.useMockApi` es `true`.
- Con `fileReplacements` de Angular (ya configurado: `development` → `environment.development.ts`),
  el build de producción **excluye el mock del bundle** (el `if` se resuelve en tiempo de compilación).
- **Verificación obligatoria:** `ng build --configuration production` y comprobar que el string
  `mock` no aparece en `dist/**/main*.js` (ni `TKT-0001`, ni los correos de los usuarios semilla).

> Esto es lo que permite que el mock **no contamine** el entregable: cuando el backend real
> exista, se desactiva una bandera y el frontend funciona contra Spring Boot sin tocar una línea
> de las features.

### Contrato que reproduce

Idéntico al §3.5 del plan, con el sobre `{ data, message }` y los errores
`{ status, message, errors? }`:

| Método y ruta | Comportamiento del mock |
|---|---|
| `POST /api/auth/login` | Valida credenciales de los 4 usuarios semilla. Devuelve `{token, user}`. 401 si no coinciden. |
| `GET /api/tickets` | Filtra por estado, prioridad, técnico y rango de fechas; pagina (`page`, `size`) y ordena (`sort`). Respeta el rol: un solicitante sólo ve los suyos. |
| `GET /api/tickets/{id}` | Devuelve el ticket con `bitacora[]` y `transicionesPermitidas[]`. 404 si no existe. 403 si un solicitante pide el ticket de otro. |
| `POST /api/tickets` | Crea con código correlativo `TKT-000N`, estado `Nuevo`, SLA según la prioridad. 400 con errores por campo. |
| `PUT /api/tickets/{id}/asignacion` | Asigna técnico y registra `ASIGNACION` en la bitácora. 403 si no es coordinador. |
| `PATCH /api/tickets/{id}/estado` | Aplica la transición **si la matriz la permite**; si no, **409**. Registra `CAMBIO_ESTADO` en la bitácora. |
| `GET/POST /api/tickets/{id}/bitacora` | Lee y añade entradas (`COMENTARIO`). |
| `POST /api/tickets/{id}/reapertura` | reabre sólo desde `Resuelto`/`Cerrado`; si no, **409**. Registra `REAPERTURA`. |
| `GET/POST/PUT/DELETE /api/categorias` | CRUD de catálogos. |
| `GET/POST/PUT/DELETE /api/prioridades` | CRUD de catálogos. |
| `GET/POST/PUT/DELETE /api/estados` | CRUD de catálogos. |
| `GET/POST/PUT/DELETE /api/usuarios` | CRUD de usuarios; **correo único** (409/400 si se repite). |
| `GET /api/reportes/indicadores` | Calcula los 8 indicadores de `Indicadores` con los mismos datos. |

### Reglas de negocio a reproducir (son las del enunciado, §1 y cap. II)

1. **Matriz de transiciones** (`mock-rules.ts`):
   - `Nuevo` → `En análisis`
   - `En análisis` → `En atención` | `En espera de terceros`
   - `En espera de terceros` → `En atención`
   - `En atención` → `En espera de terceros` | `Resuelto`
   - `Resuelto` → `Cerrado`
   - `Cerrado` → (ninguna directa; sólo reapertura)
   - `Reabierto` → `En análisis`
   - Cualquier transición no listada → **409** (CP-001).

2. **SLA**: `slaHoras` viene de la prioridad. `slaVencido` si el ticket sigue abierto y
   `now - creadoEn > slaHoras`. `horasRestantesSla` = `slaHoras - transcurridas` (o `null` si
   está cerrado/vencido).

3. **Primera respuesta y resolución**: `fechaResolucion` se fija al pasar a `Resuelto`. El
   indicador de tiempo medio de primera respuesta se calcula desde la primera entrada de
   bitácora posterior a la creación.

4. **Reapertura**: sólo desde `Resuelto` o `Cerrado`; el solicitante debe ser el dueño del
   ticket. Si no → **409** (CP-008).

5. **Permisos por rol** (tabla de la §5 del plan):
   - `SOLICITANTE`: crea tickets, ve los suyos, reabre los suyos, comenta.
   - `TECNICO`: ve los tickets asignados (y los no asignados), cambia estado, comenta.
   - `COORDINADOR`: ve todos, asigna, consulta el tablero.
   - `ADMINISTRADOR`: gestiona catálogos y usuarios; además ve todos.

6. **Código correlativo**: `TKT-0001`, `TKT-0002`, … único e irrepetible.

### Datos semilla

- **4 usuarios**, uno por rol, con contraseña conocida para las pruebas manuales (ej. `Password123!`):
  `solicitante@upc.edu.pe`, `tecnico@upc.edu.pe`, `coordinador@upc.edu.pe`, `admin@admin.com`
  (contraseña `admin@admin.com`).
  El README debe documentar estas credenciales como **exclusivas del mock**.
- **Catálogos**: 3 categorías (Hardware, Software, Red), 3 prioridades (Alta 4 h, Media 24 h,
  Baja 72 h), 7 estados con su `orden`.
- **~12 tickets** repartidos por todos los estados, con bitácora y fechas staggered para que los
  indicadores tengan valores realistas y los SLA aparezcan tanto cumplidos como vencidos.

## Consecuencias y límites (honestidad técnica)

- El mock **no es** el backend del curso. El backend Spring Boot sigue siendo obligatorio y es
  una de las HUs del equipo. El mock es un **sustituto temporal de desarrollo y demostración**.
- Cuando el backend exista, el frontend debe funcionar **sin cambios** en las features: sólo se
  cambia `useMockApi` a `false`. Por eso el mock vive en `core/mock/` y no se importa desde
  ninguna feature.
- El mock **no** se despliega en producción: el build de producción lo excluye (verificado).
- Los datos son efímeros: se reinician al recargar la página. Es intencional (no conviene
  persistir datos inventados en el navegador).

## Criterio de aceptación del lote

- `bun run build` en verde (modo desarrollo, con el mock activo).
- `ng build --configuration production` en verde **y** sin rastro del mock en el bundle.
- Tests del mock en verde: matriz de transiciones, SLA, reapertura, permisos, paginación.
- Las 10 figuras del capítulo 3 se pueden capturar con datos reales en pantalla.
