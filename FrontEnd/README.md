# FrontEnd — Angular

Cliente web del proyecto **proyectoUpc**. Angular 22 (standalone, zoneless, signals, Vitest).

## Requisitos

- Node.js `^22.22.3 || ^24.15.0 || >=26` (probado con v24.16)
- npm 10+

## Puesta en marcha

```bash
cd FrontEnd
npm install
npm start          # ng serve -> http://localhost:4200
```

## Scripts

```bash
npm start                        # servidor de desarrollo
npm run build                    # build de producción -> dist/
npm run watch                    # build en modo watch
npm test                         # tests (Vitest)
ng test --watch=false            # tests una sola vez (CI)
```

## Estructura de carpetas

Organizada **por área de funcionalidad**, no por tipo de código (guía oficial de Angular 22).

```
src/
├── app/
│   ├── app.ts / .html / .scss      componente raíz: sólo <router-outlet />
│   ├── app.config.ts                providers globales (router, http, interceptores)
│   ├── app.routes.ts                rutas raíz
│   │
│   ├── core/                        singletons de alcance aplicación
│   │   ├── config/app-config.ts     constantes (URL de la API, clave del token)
│   │   ├── http/api-service.ts      envoltura de HttpClient con URL base
│   │   ├── auth/
│   │   │   ├── auth-service.ts      login / logout / token JWT
│   │   │   ├── auth-interceptor.ts  añade "Authorization: Bearer <token>"
│   │   │   └── auth-guard.ts        protege rutas privadas
│   │   │   ├── mock/                    backend simulado (sólo desarrollo)
│   │   │   │   ├── mock-api.interceptor.ts  intercepta /api/** y enruta al mock
│   │   │   │   ├── mock-router.ts          método + ruta -> manejador
│   │   │   │   ├── mock-db.ts              estado en memoria
│   │   │   │   ├── mock-seed.ts            datos iniciales (4 usuarios, catálogos, tickets)
│   │   │   │   └── mock-rules.ts           transiciones, SLA, reapertura, permisos
│   │   └── models/                  interfaces de dominio
│   │       ├── auth.ts
│   │       └── api-response.ts
│   │
│   ├── shared/                      piezas reutilizables, sin estado global
│   │   ├── ui/button/               <app-button> (variantes primary|secondary|ghost)
│   │   ├── ui/card/                 <app-card> (contenedor con título)
│   │   └── pipes/initials-pipe.ts   "Ada Lovelace" -> "AL"
│   │
│   ├── layout/                      shell de la aplicación
│   │   ├── layout.ts / .html / .scss
│   │   ├── header/                  cabecera + navegación + logout
│   │   ├── sidebar/                 menú lateral
│   │   └── footer/                  pie de página
│   │
│   └── features/                    áreas de negocio, todas con lazy loading
│       ├── home/                    landing
│       ├── auth/login/              formulario de acceso
│       └── dashboard/               ruta protegida por authGuard
├── environments/                  environment.ts (prod) y environment.development.ts
├── public/                        recursos estáticos (favicon, imágenes)
└── styles/
    ├── styles.css                 estilos globales: tokens del tema (@theme) y tema de Material
    └── PaletaColores.MD           guía de color del producto: qué color es y cuándo usarlo
```

### Rutas

| Ruta         | Carga                 | Protegida        |
| ------------ | --------------------- | ---------------- |
| `/`          | `features/home`       | No               |
| `/login`     | `features/auth/login` | No               |
| `/dashboard` | `features/dashboard`  | Sí (`authGuard`) |

Cada ruta se carga con `loadComponent`, así que Angular genera un chunk aparte por vista
(verificado en el build: `login`, `home` y `dashboard` aparecen como _lazy chunks_).

## Conexión con el backend

`environment.apiUrl` es `/api` en ambos entornos. En desarrollo el proxy de Angular reenvía
`/api` → `http://localhost:8080`, lo que evita CORS:

```jsonc
// proxy.conf.json
{ "/api": { "target": "http://localhost:8080", "secure": false, "changeOrigin": true } }
```

El proxy está activo en `ng serve` (`angular.json` → `serve.options.proxyConfig`).

Si el puerto 8080 está ocupado por otro servicio, cambia el destino en `proxy.conf.json`
y el `apiUrl` en `src/environments/`. Spring Boot acepta el puerto por variable de entorno:

```bash
# Backend
SERVER_PORT=8081 java -jar backend.jar

# FrontEnd/proxy.conf.json
{ "/api": { "target": "http://localhost:8081", ... } }
```

Para hablar con la API usa `ApiService` (`core/http/api-service.ts`), que ya antepone la URL base:

```ts
private readonly api = inject(ApiService);

readonly usuarios$ = this.api.get<User[]>('/usuarios');
```

## Backend simulado (`core/mock`)

> **El backend de Spring Boot todavía no existe.** Mientras tanto, el frontend incluye un
> **backend simulado** que vive en el navegador (`src/app/core/mock/`) y reproduce el contrato
> REST y las reglas de negocio del enunciado: matriz de transiciones (409 si la transición no
> está permitida), SLA y horas restantes, reapertura, permisos por rol, código correlativo
> `TKT-000N`, correo único en usuarios, bitácora cronológica e indicadores del tablero.

### Cómo se activa

| Entorno                 | `environment.useMockApi` | Efecto                                                               |
| ----------------------- | ------------------------ | -------------------------------------------------------------------- |
| Desarrollo (`ng serve`) | `true`                   | Las peticiones a `/api/**` las responde el mock, sin salir a la red. |
| Producción (`ng build`) | `false`                  | Las peticiones van a la API real de Spring Boot.                     |

El interceptor del mock (`core/mock/mock-api.interceptor.ts`) se registra **antes** que
`authInterceptor` y `errorInterceptor`: sustituye por completo la capa de red y es la autoridad
del servidor (valida token, permisos y reglas antes de que la interfaz haga nada).

### El mock **no** llega al bundle de producción

Hay dos barreras, y las dos están verificadas en el build:

1. La bandera `environment.useMockApi` es `false` en producción, así que el interceptor del mock
   no se registra.
2. `angular.json` → `configurations.production.fileReplacements` sustituye
   `core/mock/mock-registration.ts` por `core/mock/mock-registration.stub.ts` (que no importa
   **ningún** módulo del mock). El empaquetador, por tanto, no puede arrastrar el mock al
   bundle.

Comprobación (debe devolver vacío):

```bash
ng build --configuration production
Select-String -Path "dist\upc-frontend\browser\main*.js" -Pattern "TKT-0001|mock-db|coordinador@upc.edu.pe"
```

En el bundle de producción sólo queda la bandera `useMockApi: false`; no hay ni la semilla de
datos ni las reglas del mock.

### Credenciales **exclusivas del mock**

> ⚠️ Estas cuentas **no existen** en el backend real: son datos inventados para poder demostrar
> el sistema. Cuando Spring Boot esté listo, `useMockApi` pasa a `false` y el login valida contra
> las credenciales del backend (hash + tabla `usuarios`).

| Rol           | Correo                   | Contraseña        |
| ------------- | ------------------------ | ----------------- |
| Solicitante   | `solicitante@upc.edu.pe` | `Password123!`    |
| Técnico       | `tecnico@upc.edu.pe`     | `Password123!`    |
| Coordinador   | `coordinador@upc.edu.pe` | `Password123!`    |
| Administrador | `admin@admin.com`        | `admin@admin.com` |

Los datos del mock son **efímeros**: se reinician al recargar la página (es intencional; no
conviene persistir datos inventados en el navegador).

### Endpoints que expone el mock

| Método y ruta                                | Descripción                                                                                                   |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `POST /api/auth/login`                       | Valida las credenciales de los 4 usuarios semilla y devuelve `{ token, user }`.                               |
| `GET /api/tickets`                           | Listado con filtros (estado, prioridad, técnico, rango de fechas), paginación y ordenamiento. Respeta el rol. |
| `GET /api/tickets/{id}`                      | Detalle con `bitacora[]` cronológica y `transicionesPermitidas[]`.                                            |
| `POST /api/tickets`                          | Alta con código correlativo `TKT-000N` y estado `Nuevo`.                                                      |
| `PUT /api/tickets/{id}/asignacion`           | Asigna técnico (sólo coordinador) y registra `ASIGNACION`.                                                    |
| `PATCH /api/tickets/{id}/estado`             | Aplica la transición; **409** si la matriz no la permite.                                                     |
| `GET`/`POST /api/tickets/{id}/bitacora`      | Historial cronológico y registro de comentarios.                                                              |
| `POST /api/tickets/{id}/reapertura`          | Reabre desde `Resuelto`/`Cerrado`; **409** si no es elegible.                                                 |
| `GET`/`POST`/`PUT`/`DELETE /api/categorias`  | CRUD del catálogo de categorías.                                                                              |
| `GET`/`POST`/`PUT`/`DELETE /api/prioridades` | CRUD del catálogo de prioridades (con `slaHoras`).                                                            |
| `GET`/`POST`/`PUT`/`DELETE /api/estados`     | CRUD del catálogo de estados (con `orden`).                                                                   |
| `GET`/`POST`/`PUT`/`DELETE /api/usuarios`    | CRUD de usuarios con **correo único**.                                                                        |
| `GET /api/roles`                             | Catálogo de roles (auxiliar de la administración de usuarios).                                                |
| `GET /api/reportes/indicadores`              | Calcula los 8 indicadores del tablero.                                                                        |

El detalle completo del diseño está en [`docs/MOCK-BACKEND.md`](docs/MOCK-BACKEND.md).

## Convenciones

- Componentes standalone, `ChangeDetectionStrategy.OnPush` y signals (`input()`, `output()`).
- `inject()` en lugar de inyección por constructor.
- Selectores con prefijo `app-`.
- Nombres de archivo en kebab-case, con el sufijo de tipo (`auth-service.ts`, `auth-guard.ts`).
- Tests con Vitest, junto al código (`*.spec.ts`).

## Notas de Git

- `node_modules/`, `dist/`, `.angular/cache/` y `coverage/` están ignorados en `FrontEnd/.gitignore`.
- Los secretos van en `.env` (ignorado). Usa `.env.example` como plantilla versionada.

## Modelos de dominio (`shared/models/`)

Interfaces TypeScript **puras** (sin lógica, sin clases, sin dependencias de Angular) que
modelan el dominio de SIGET tal y como lo devuelve el backend:

| Fichero          | Contenido                                                                                                     |
| ---------------- | ------------------------------------------------------------------------------------------------------------- |
| `ticket.ts`      | `Ticket`, `TicketResumen`, `TicketCreado`, `EstadoTicket`, `Transicion`, `CategoriaTicket`, `PrioridadTicket` |
| `bitacora.ts`    | `Bitacora`, `TipoBitacora`, `AutorBitacora`                                                                   |
| `catalogo.ts`    | `Categoria`, `Prioridad` (con `slaHoras`), `Estado` (con `orden` y `esFinal`)                                 |
| `usuario.ts`     | `Usuario`, `UsuarioResumen`, `Rol`, **`RolNombre`** (fuente canónica de roles)                                |
| `indicadores.ts` | `Indicadores` y las series `porEstado` / `porPrioridad` / `porTecnico`                                        |
| `paginacion.ts`  | `Pagina<T>`, `ParametrosPaginacion`, `Ordenamiento`                                                           |
| `filtros.ts`     | `FiltrosTicket`                                                                                               |
| `index.ts`       | Barril (`export type`, compatible con `isolatedModules`)                                                      |

Convenciones aplicadas en todos ellos:

- Los identificadores son `string` (UUID o código correlativo), nunca `number`.
- Las fechas son cadenas **ISO-8601** (`string`), no `Date`: es lo que emite JSON y evita
  desfases de zona horaria entre servidor y navegador.
- Los campos opcionales se marcan con `?` y su JSDoc explica cuándo aplican.
- `EstadoTicket` es una unión cerrada con los 7 estados del ciclo de vida
  (`Nuevo`, `En análisis`, `En atención`, `En espera de terceros`, `Resuelto`, `Cerrado`,
  `Reabierto`), en lugar de `string` libre.

> Nota de nomenclatura: `Categoria`, `Prioridad` y `Estado` son las entidades **administrables**
> del catálogo; las proyecciones de sólo lectura que viajan dentro de un ticket son
> `CategoriaTicket` y `PrioridadTicket`.

## Calidad: ESLint, SonarQube y cobertura

### ESLint

Configuración en formato _flat config_ (`eslint.config.js`): `typescript-eslint`
(`recommended` + `stylistic`), `angular-eslint` (TypeScript + plantillas + accesibilidad),
`eslint-plugin-tailwindcss` y `eslint-plugin-sonarjs`.

```bash
ng add @angular-eslint/schematics   # añade el target "lint" a angular.json
npx ng lint                          # ejecuta el lint
```

- Los `*.spec.ts` quedan exentos de las reglas de estilo, pero **no** de `sonarjs`:
  SonarQube debe analizar también los tests.
- `eslint-plugin-tailwindcss` analiza el orden y la validez de las clases de Tailwind v4.
  Limitación conocida: el plugin recoge clases de ficheros JS/TS/JSX/Vue/Svelte, **no** de las
  plantillas `.html` de Angular (su AST no implementa `defineTemplateBodyVisitor`). En este
  proyecto el estilo vive en las plantillas, así que la cobertura real de Tailwind la da el
  propio compilador (una clase inexistente no genera CSS).
- Si `eslint-plugin-tailwindcss` no está instalado, la configuración lo detecta y sigue
  funcionando sin las reglas de Tailwind.

### SonarQube

`sonar-project.properties` define el proyecto, las fuentes (`src`), los tests (`src`) y la
ruta del informe de cobertura (`coverage/upc-frontend/lcov.info`). Los secretos
`SONAR_TOKEN` y `SONAR_HOST_URL` se configuran como _secrets_ del repositorio; nunca en el
código.

### Cobertura

El builder `@angular/build:unit-test` genera la cobertura con Vitest:

```jsonc
// angular.json -> projects.upc-frontend.architect.test.options
{
  "coverage": true,
  "coverageInclude": ["src/app/**/*.ts"],
  "coverageReporters": ["text", "lcov", "html"],
  "coverageThresholds": {
    "lines": 95,
    "statements": 95,
    "functions": 90,
    "branches": 85,
  },
}
```

Con `coverageReporters` incluyendo `lcov`, el informe queda en
`coverage/upc-frontend/lcov.info`, que es la ruta que consume SonarQube.

## CI (GitHub Actions)

`.github/workflows/frontend-ci.yml` (en la raíz del repositorio) se dispara en `push` a
`develop`/`main` y en `pull_request` hacia `develop`. Tiene tres jobs:

| Job              | Qué hace                                                                                   |
| ---------------- | ------------------------------------------------------------------------------------------ |
| `build-and-test` | `npm ci` → `npm run build` → `npm run test:coverage` y publica la cobertura como artefacto |
| `lint`           | `npm ci` → `npx ng lint`                                                                   |
| `sonar`          | Escaneo con `sonarsource/sonarqube-scan-action` (necesita `build-and-test`)                |

## Docker + nginx

```bash
# Contexto de construcción: la carpeta FrontEnd
docker build -f FrontEnd/Dockerfile -t siget-frontend FrontEnd
```

- **Etapa `build`**: `node:24-alpine`, `npm ci` con caché de BuildKit y `npm run build`.
- **Etapa `runtime`**: `nginx:1.27-alpine`. Copia `dist/upc-frontend/browser` (ruta de salida
  verificada) a `/usr/share/nginx/html` y `nginx.conf` a `/etc/nginx/conf.d/default.conf`.
- Expone el **puerto 80**. La imagen oficial de nginx arranca el proceso _master_ como root
  porque necesita abrir un puerto privilegiado (< 1024); los procesos _worker_ sí se ejecutan
  con el usuario sin privilegios `nginx`. Para un contenedor totalmente sin privilegios
  puede usarse `nginxinc/nginx-unprivileged`, que escucha en el 8080 (habría que mapear
  `4200:8080`).
- `nginx.conf` hace de proxy inverso de `/api` → `http://backend:8080` (con `Host`,
  `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto` y `proxy_http_version 1.1`), sirve el
  _fallback_ a `index.html` imprescindible para las rutas lazy de Angular, cachea los
  assets con hash como `immutable` y `no-cache` el `index.html`, y activa `gzip`.
