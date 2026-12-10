# proyectoUpc

Monorepo con dos proyectos: **frontend Angular** y **backend Spring Boot**.

```
proyectoUpc/
├── Backend/          API REST — Spring Boot (Java)   [pendiente]
├── FrontEnd/         SPA — Angular 22                 [listo]
│   ├── src/app/
│   │   ├── core/     singletons: config, http, auth (service, interceptor, guard), models
│   │   ├── shared/   piezas reutilizables: ui/button, ui/card, pipes
│   │   ├── layout/   shell: header, sidebar, footer
│   │   └── features/ áreas de negocio con lazy loading: home, auth/login, dashboard
│   ├── src/environments/   configuración dev / prod
│   └── proxy.conf.json     /api → localhost:8080 en desarrollo
├── .gitattributes    Finales de línea (LF) y binarios con Git LFS
├── .editorconfig     Formato consistente entre ambos proyectos
├── .gitignore        Reglas generales del repositorio
├── .gitmessage       Plantilla de commit (Conventional Commits)
└── .github/          Plantilla de Pull Request
```

## Ramas

| Rama | Uso |
|------|-----|
| `main` | Código en producción. Sólo entra mediante *merge* desde `develop` (o *hotfix*). |
| `develop` | Rama de integración. Todo PR apunta aquí. |
| `feature/<nombre>` | Nueva funcionalidad, desde `develop`. |
| `fix/<nombre>` | Corrección, desde `develop`. |
| `hotfix/<nombre>` | Corrección urgente en producción, desde `main` (se mergea a `main` **y** `develop`). |

```bash
git switch develop
git switch -c feature/login        # nueva rama de trabajo
git switch main                    # volver a main
git merge --no-ff develop          # integrar en main al publicar
```

## Commits

Usamos [Conventional Commits](https://www.conventionalcommits.org/). La plantilla ya está configurada (`commit.template`):

```
feat(backend): agregar endpoint de registro
fix(frontend): corregir validación del formulario de login
chore(deps): actualizar dependencias de Angular
```

El ámbito (`frontend` / `backend` / `api` / `deps`) indica en qué proyecto impacta el cambio, algo especialmente útil en un monorepo.

## Comandos habituales

```bash
git status                  # ver cambios
git add -p                  # añadir cambios por partes
git commit                  # abre la plantilla de mensaje
git log --oneline --graph   # historial resumido
git switch develop && git pull
git push origin develop
```

## Secretos

- `.env` y los archivos `application-local.*` / `application-dev.*` están ignorados por Git.
- Los archivos de ejemplo (`*.example`, `*.template`) sí se versionan: copia uno y renómbralo.
- Nunca subas claves, tokens ni contraseñas.

## Git LFS

Los binarios pesados (imágenes, vídeo, fuentes de diseño, fuentes tipográficas) se guardan con Git LFS, ya configurado en este repositorio.

```bash
git lfs ls-files             # ver archivos gestionados por LFS
git lfs install               # (ya ejecutado) re-activar si se reinstala Git
```

## Despliegue

El flujo habitual es:

```bash
git switch main
git merge --no-ff develop
git tag -a v1.0.0 -m "v1.0.0"
git push origin main --tags
```
