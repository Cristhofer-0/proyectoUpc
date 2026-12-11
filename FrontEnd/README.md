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
└── styles.scss                    estilos globales y variables CSS
```

### Rutas

| Ruta        | Carga            | Protegida |
|-------------|------------------|-----------|
| `/`         | `features/home`  | No        |
| `/login`    | `features/auth/login` | No   |
| `/dashboard`| `features/dashboard` | Sí (`authGuard`) |

Cada ruta se carga con `loadComponent`, así que Angular genera un chunk aparte por vista
(verificado en el build: `login`, `home` y `dashboard` aparecen como *lazy chunks*).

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

| Fichero | Contenido |
|---|---|
| `ticket.ts` | `Ticket`, `TicketResumen`, `TicketCreado`, `EstadoTicket`, `Transicion`, `CategoriaTicket`, `PrioridadTicket` |
| `bitacora.ts` | `Bitacora`, `TipoBitacora`, `AutorBitacora` |
| `catalogo.ts` | `Categoria`, `Prioridad` (con `slaHoras`), `Estado` (con `orden` y `esFinal`) |
| `usuario.ts` | `Usuario`, `UsuarioResumen`, `Rol`, **`RolNombre`** (fuente canónica de roles) |
| `indicadores.ts` | `Indicadores` y las series `porEstado` / `porPrioridad` / `porTecnico` |
| `paginacion.ts` | `Pagina<T>`, `ParametrosPaginacion`, `Ordenamiento` |
| `filtros.ts` | `FiltrosTicket` |
| `index.ts` | Barril (`export type`, compatible con `isolatedModules`) |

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

Configuración en formato *flat config* (`eslint.config.js`): `typescript-eslint`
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
`SONAR_TOKEN` y `SONAR_HOST_URL` se configuran como *secrets* del repositorio; nunca en el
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
    "branches": 85
  }
}
```

Con `coverageReporters` incluyendo `lcov`, el informe queda en
`coverage/upc-frontend/lcov.info`, que es la ruta que consume SonarQube.

## CI (GitHub Actions)

`.github/workflows/frontend-ci.yml` (en la raíz del repositorio) se dispara en `push` a
`develop`/`main` y en `pull_request` hacia `develop`. Tiene tres jobs:

| Job | Qué hace |
|---|---|
| `build-and-test` | `npm ci` → `npm run build` → `npm run test:coverage` y publica la cobertura como artefacto |
| `lint` | `npm ci` → `npx ng lint` |
| `sonar` | Escaneo con `sonarsource/sonarqube-scan-action` (necesita `build-and-test`) |

## Docker + nginx

```bash
# Contexto de construcción: la carpeta FrontEnd
docker build -f FrontEnd/Dockerfile -t siget-frontend FrontEnd
```

- **Etapa `build`**: `node:24-alpine`, `npm ci` con caché de BuildKit y `npm run build`.
- **Etapa `runtime`**: `nginx:1.27-alpine`. Copia `dist/upc-frontend/browser` (ruta de salida
  verificada) a `/usr/share/nginx/html` y `nginx.conf` a `/etc/nginx/conf.d/default.conf`.
- Expone el **puerto 80**. La imagen oficial de nginx arranca el proceso *master* como root
  porque necesita abrir un puerto privilegiado (< 1024); los procesos *worker* sí se ejecutan
  con el usuario sin privilegios `nginx`. Para un contenedor totalmente sin privilegios
  puede usarse `nginxinc/nginx-unprivileged`, que escucha en el 8080 (habría que mapear
  `4200:8080`).
- `nginx.conf` hace de proxy inverso de `/api` → `http://backend:8080` (con `Host`,
  `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto` y `proxy_http_version 1.1`), sirve el
  *fallback* a `index.html` imprescindible para las rutas lazy de Angular, cachea los
  assets con hash como `immutable` y `no-cache` el `index.html`, y activa `gzip`.

