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
