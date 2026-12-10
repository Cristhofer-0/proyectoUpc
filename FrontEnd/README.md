# FrontEnd — Angular

Cliente web del proyecto **proyectoUpc**.

## Requisitos

- Node.js 20+ (probado con v24)
- npm 10+ / Angular CLI

## Puesta en marcha

```bash
cd FrontEnd
npm install
npm start          # servidor de desarrollo en http://localhost:4200
```

## Scripts habituales

```bash
npm start          # ng serve
npm run build      # ng build  -> dist/
npm test           # ng test
npm run lint       # lint
```

## Conexión con el backend

El cliente consume la API del proyecto `Backend/`. La URL base se define en el archivo de entorno:

```
FrontEnd/src/environments/environment.ts
```

Los valores reales se guardan en `environment.local.ts` (ignorado por Git). Versiona sólo `environment.ts` con los valores por defecto y `environment.example.ts` como plantilla.

## Notas de Git

- `node_modules/`, `dist/`, `.angular/cache/` y `coverage/` están ignorados en `FrontEnd/.gitignore`.
- Los secretos van en `.env` (ignorado). Usa `.env.example` como plantilla versionada.
