# syntax=docker/dockerfile:1.7
# =============================================================================
# Imagen de producción del frontend de SIGET (Angular 22 + Tailwind CSS v4)
# =============================================================================
# Construcción en dos etapas:
#
#   1. `build`   -> compila la aplicación con Node 24 (imagen `node:24-alpine`).
#   2. `runtime` -> sirve los ficheros estáticos con nginx (`nginx:1.27-alpine`).
#
# La imagen final no contiene Node ni las dependencias de desarrollo: sólo el
# HTML/CSS/JS generado y la configuración de nginx.
#
# Construir desde la raíz del repositorio (el contexto incluye `FrontEnd/`):
#   docker build -f FrontEnd/Dockerfile -t siget-frontend FrontEnd
#
# -----------------------------------------------------------------------------

# --- Etapa 1: compilación -----------------------------------------------------
FROM node:24-alpine AS build

WORKDIR /app

# Se copian primero sólo los manifiestos de dependencias para que la capa de
# `npm ci` se reutilice en caché mientras no cambien las dependencias.
COPY package.json package-lock.json ./

# Caché de npm montada como volumen de BuildKit: evita volver a descargar los
# paquetes en cada compilación. Si el daemon no soporta `--mount`, la capa
# sigue siendo válida (simplemente no habrá caché).
RUN --mount=type=cache,target=/root/.npm npm ci

# Código fuente (el `.dockerignore` excluye `node_modules`, `dist`, etc.).
COPY . .

# `npm run build` ejecuta `ng build` con la configuración `production`
# (la que define `outputHashing: "all"`), de modo que los assets llevan hash
# en el nombre y se pueden cachear de forma indefinida.
RUN npm run build

# --- Etapa 2: servidor estático ----------------------------------------------
FROM nginx:1.27-alpine AS runtime

# Configuración del servidor: proxy de `/api` hacia el backend y soporte de
# rutas *lazy* de Angular (fallback a `index.html`).
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Salida del build de Angular. Ruta verificada: `angular.json` deja el
# `outputPath` por defecto (`dist/upc-frontend`) y el builder
# `@angular/build:application` emite los ficheros del navegador en el
# subdirectorio `browser/`.
COPY --from=build /app/dist/upc-frontend/browser /usr/share/nginx/html

# Documentación de la decisión sobre el usuario:
#
# La imagen oficial `nginx:1.27-alpine` arranca el proceso *master* como root
# porque necesita abrir el puerto 80 (puerto privilegiado, < 1024) y escribir
# en `/var/run/nginx.pid`. Los procesos *worker* sí se ejecutan con el usuario
# sin privilegios `nginx`, que es el comportamiento por defecto de la imagen.
#
# La alternativa totalmente sin privileges es `nginxinc/nginx-unprivileged`,
# que escucha en el puerto 8080 y exige mapear `4200:8080` en `docker-compose`.
# Se mantiene el puerto 80 para respetar el contrato documentado en el plan
# (§8: `frontend 4200:80`).

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
