# PaletaColores — SIGET

Guía de color del Sistema de Gestión de Tickets de Soporte Técnico. Está escrita para que una IA (o una persona) sepa **qué es cada color, cuándo usarlo y cuándo no**.

- Fuente de verdad de los valores: bloque `@theme static` de `styles.css`.
- Stack: Tailwind CSS v4 (utilities) + Angular Material (componentes).
- Si este documento y el código difieren, se corrige el código para que coincida con este documento.

---

## 1. Concepto

**Marca "Brasa" + negro cálido + blanco.** El color de marca `#C5310E` es un rojo-anaranjado intenso. Sobre fondos blancos y neutros cálidos funciona como acento de acción; sobre el negro cálido (`ink`) resalta con fuerza.

Proporción objetivo en pantalla: **~85 % neutros** (blanco, grises cálidos, negro), **~10 % marca**, **~5 % estados** (éxito, aviso, error, info).

---

## 2. Reglas de oro (leer primero)

1. **Nunca escribir hex en plantillas o CSS de componente.** Usar tokens: `bg-primary`, `text-text-muted`, `var(--color-border)`, etc.
2. **La marca NO es un estado.** `#C5310E` significa "acción / identidad". Error, urgencia y vencimiento usan `danger` (carmesí `#BE123C`). Marca y danger son parientes cercanos: **nunca los pongas juntos sin un icono o texto que desambigüe** (ej. un botón primario junto a un chip "Vencido").
3. **Un solo botón primario por vista/diálogo.** El resto son secundarios (borde `border-strong`, texto `text`).
4. **El color nunca es el único portador de información.** Prioridad, SLA y estado llevan siempre texto (y de ser posible icono), además del color.
5. **Texto sobre color:** sobre `primary` y sobre los colores sólidos de estado, texto blanco. Sobre los `-soft`, el `-strong` de su familia.
6. **Neutros cálidos, no azulados.** No usar `slate-*`, `gray-*` ni `black`/`#000` de Tailwind. El negro del sistema es `ink`.
7. **Contraste mínimo AA:** 4.5:1 para texto, 3:1 para iconos y bordes de controles.

---

## 3. Marca

### Escala `brand` (`bg-brand-600`, `text-brand-700`, …)

| Token | Hex | Uso |
|---|---|---|
| `brand-50` | `#FEF4F1` | Fondo de hover muy sutil sobre blanco |
| `brand-100` | `#FDE6DF` | Fondo de ítem seleccionado (= `primary-soft`) |
| `brand-200` | `#FACDBF` | Borde de elemento seleccionado, selección de texto |
| `brand-300` | `#F5A892` | Decorativo, ilustraciones |
| `brand-400` | `#EC7550` | **Acento sobre fondo oscuro** (texto/iconos sobre `ink`, 6.5:1) |
| `brand-500` | `#DC4A24` | Anillo de foco, hover sobre fondo oscuro |
| `brand-600` | `#C5310E` | **COLOR BASE** (= `primary`) |
| `brand-700` | `#A3260B` | Hover/pressed del primario (= `primary-dark`) |
| `brand-800` | `#861F0C` | Texto de marca sobre fondos claros cuando se necesita más peso |
| `brand-900` | `#6F1C0F` | Texto sobre `primary-soft` |
| `brand-950` | `#3C0C05` | Casi negro de marca; selección de texto |

### Roles semánticos (preferir estos en plantillas)

| Token | Hex | Qué es | Úsalo en | NO lo uses en |
|---|---|---|---|---|
| `primary` | `#C5310E` | Color de acción e identidad | Botón principal, enlaces, tab/ítem activo, checkbox/radio/switch marcados, barras de progreso | Errores, alertas, "vencido", prioridad alta |
| `primary-dark` | `#A3260B` | Variante oscura de `primary` | `:hover` y `:active` del botón principal y de los enlaces | Estado base |
| `primary-soft` | `#FDE6DF` | Fondo suave de marca | Fila/ítem seleccionado, badge de marca, resaltado de búsqueda | Fondos grandes de página |
| `primary-soft-text` | `#6F1C0F` | Texto sobre `primary-soft` | Texto dentro de elementos `primary-soft` | Texto sobre fondo blanco |
| `on-primary` | `#FFFFFF` | Texto/icono sobre `primary` | Etiqueta del botón principal | Otros fondos |
| `ring` | `#DC4A24` | Anillo de foco de teclado | `:focus-visible` (ya aplicado globalmente) | Decoración |

---

## 4. Superficies, bordes y texto (neutros cálidos)

| Token | Hex | Qué es | Úsalo en |
|---|---|---|---|
| `surface` | `#FFFFFF` | Papel | Tarjetas, tablas, cabecera clara, diálogos, inputs |
| `surface-alt` | `#F7F5F3` | Fondo de la aplicación | `body`, áreas entre tarjetas, bandas alternas |
| `surface-sunken` | `#EFEBE7` | Zona hundida | Cabecera de tabla, input deshabilitado, hover de fila |
| `border` | `#E5E0DB` | Línea sutil | Bordes de tarjeta, divisores, separadores de fila |
| `border-strong` | `#CFC7BF` | Línea marcada | Borde de inputs en reposo, botón secundario |
| `text` | `#1A1614` | Texto principal | Títulos, cuerpo, valores de tabla |
| `text-muted` | `#6B635C` | Texto secundario | Descripciones, metadatos, etiquetas de campo, cabeceras de columna |
| `text-subtle` | `#7C746C` | Texto terciario | Placeholders, texto de ayuda. **Nunca** para información crítica |

Jerarquía de capas (de fondo a frente): `surface-alt` → `surface` (tarjeta con `border` + `shadow-card`) → diálogo/menú (`surface` + `shadow-pop`).

---

## 5. Negro (`ink`) — estructura oscura

El negro del sistema es **cálido**, nunca `#000`.

| Token | Hex | Uso |
|---|---|---|
| `ink` | `#14120F` | Fondo de barra lateral y pantalla de acceso |
| `ink-2` | `#1C1915` | Cabecera oscura, panel elevado sobre `ink` |
| `ink-3` | `#262119` | Hover de ítem de navegación, ítem activo (junto a un indicador `brand-400`) |
| `line` | `#3A332A` | Divisores sobre fondo oscuro |
| `bone` | `#F4EFE6` | Texto principal sobre `ink` |
| `bone-dim` | `#A89D8C` | Texto secundario sobre `ink` (6.9:1) |

**Patrón recomendado de navegación:** barra lateral `ink`, ítems en `bone-dim`; hover `ink-3` + `bone`; ítem activo `ink-3` + `bone` + borde izquierdo de 3 px `brand-400`. Contenido principal en `surface-alt` con tarjetas `surface`.

Sobre `ink`, el acento de marca es **`brand-400`** (no `primary`, que tiene solo 3.4:1 contra `ink` y sirve para relleno con texto blanco, no para texto).

---

## 6. Estados semánticos

Cada estado tiene tres tonos: **sólido** (iconos, bordes, texto sobre blanco, relleno con texto blanco), **`-soft`** (fondo de chip o alerta) y **`-strong`** (texto sobre el `-soft`).

| Estado | Sólido | `-soft` | `-strong` | Significa |
|---|---|---|---|---|
| `success` | `#15803D` | `#DCFCE7` | `#14532D` | Completado, resuelto, a tiempo |
| `warning` | `#B45309` | `#FEF3C7` | `#78350F` | Atención, en riesgo, pendiente de acción |
| `danger` | `#BE123C` | `#FFE4E6` | `#881337` | Error, vencido, acción destructiva, prioridad alta |
| `info` | `#1D4ED8` | `#DBEAFE` | `#1E3A8A` | Informativo, neutral-azul |

**Receta de chip:** `bg-{estado}-soft text-{estado}-strong` + punto o icono de color sólido. Ej.: `bg-danger-soft text-danger-strong`.
**Receta de alerta:** fondo `-soft`, borde izquierdo de 4 px sólido, texto `text`, icono sólido.
**Botón destructivo** (eliminar, cancelar ticket): relleno `danger`, texto blanco, **siempre con texto explícito** ("Eliminar ticket"). Nunca con `primary`.

> Por qué `danger` no es rojo "puro": la marca ya ocupa el rojo-anaranjado (matiz ≈ 12°). `danger` es carmesí (matiz ≈ 347°, más frío/rosado) para que ambos se distingan. Aun así, ver regla de oro nº 2.

---

## 7. Dominio de tickets

### Prioridad

| Token | Hex | Etiqueta |
|---|---|---|
| `priority-alta` | `#BE123C` | Alta |
| `priority-media` | `#B45309` | Media |
| `priority-baja` | `#2563EB` | Baja |

Uso: chip con punto de color + texto ("Alta"), borde izquierdo de fila, serie de gráficos. Para el fondo del chip usar `color-mix(in srgb, var(--color-priority-alta) 12%, white)` o el `-soft` equivalente.

### SLA

| Token | Hex | Significa |
|---|---|---|
| `sla-vencido` | `#BE123C` | Plazo excedido |
| `sla-riesgo` | `#B45309` | Por vencer (umbral a definir, p. ej. último 20 % del plazo) |
| `sla-cumplido` | `#15803D` | Dentro de plazo / cerrado a tiempo |

### Estado del ticket (propuesto; ajustar a los estados reales)

| Token | Hex | Estado |
|---|---|---|
| `status-abierto` | `#1D4ED8` | Abierto / nuevo |
| `status-en-progreso` | `#6D28D9` | En progreso |
| `status-en-espera` | `#B45309` | En espera (de cliente o tercero) |
| `status-resuelto` | `#15803D` | Resuelto |
| `status-cerrado` | `#6B635C` | Cerrado / archivado |

> Los chips de **estado** y de **prioridad** pueden compartir tono (azul, ámbar). Se diferencian por **forma**: prioridad = chip con punto; estado = chip relleno suave con texto. Mantener esa convención.

---

## 8. Gráficos del tablero

Orden fijo de series (no reordenar entre gráficos): `chart-1` `#C5310E` · `chart-2` `#2563EB` · `chart-3` `#15803D` · `chart-4` `#D97706` · `chart-5` `#6D28D9` · `chart-6` `#6B635C`.
Cuando la serie tenga significado semántico (prioridad, SLA), usar los tokens de dominio, no `chart-*`.

---

## 9. Angular Material

Material usa variables `--mat-sys-*`, re-mapeadas en `styles.css` (bloque `:root` **fuera de `@layer`**, a propósito: el CSS prebuilt de Material no está en capa y ganaría a `@layer base`).

| Variable Material | Apunta a |
|---|---|
| `--mat-sys-primary` / `on-primary` | `primary` / blanco |
| `--mat-sys-primary-container` / `on-…` | `primary-soft` / `primary-soft-text` |
| `--mat-sys-secondary-container` | `#ECE7E2` (chips y botones tonales neutros) |
| `--mat-sys-error` / `error-container` | `danger` / `danger-soft` |
| `--mat-sys-surface`, `background` | `surface`, `surface-alt` |
| `--mat-sys-outline`, `outline-variant` | `#8A8179`, `border` |
| `--mat-sys-inverse-surface` | `ink-3` (snackbar, tooltip) |

Reglas: no sobrescribir colores de Material con `!important`; si algo se ve azul, falta mapear su variable `--mat-sys-*` en `styles.css`.

---

## 10. Tokens heredados (no usar en código nuevo)

`amber`, `amber-deep`, `rose` pertenecían a la paleta "editorial" del login. `amber` y `amber-deep` ahora son **alias** de `brand-400` y `brand-500`; `rose` conserva su valor. Se mantienen solo para no romper `login.css`. En código nuevo usar `brand-*`.

---

## 11. Contraste verificado (sobre fondo indicado)

| Combinación | Ratio | Resultado |
|---|---|---|
| Blanco sobre `primary` `#C5310E` | 5.5:1 | AA texto |
| `text` sobre `surface` | ≈16:1 | AAA |
| `text-muted` sobre `surface` | ≈5.8:1 | AA |
| `text-subtle` sobre `surface` | ≈4.6:1 | AA (límite) |
| `brand-400` sobre `ink` | ≈6.5:1 | AA |
| `ring` sobre `surface` | ≈4.2:1 | AA no-texto (≥3:1) |
| `primary` sobre `ink` | ≈3.4:1 | Solo no-texto (relleno/borde) |

---

## 12. Ejemplos rápidos (Tailwind v4)

```html
<!-- Botón principal -->
<button class="bg-primary hover:bg-primary-dark text-on-primary rounded-md px-4 py-2 font-medium">
  Crear ticket
</button>

<!-- Botón secundario -->
<button class="bg-surface border border-border-strong text-text hover:bg-surface-sunken rounded-md px-4 py-2">
  Cancelar
</button>

<!-- Botón destructivo -->
<button class="bg-danger text-white rounded-md px-4 py-2">Eliminar ticket</button>

<!-- Tarjeta -->
<section class="bg-surface border border-border rounded-lg shadow-card p-4">
  <h3 class="text-text font-semibold">Tickets abiertos</h3>
  <p class="text-text-muted text-sm">Últimas 24 horas</p>
</section>

<!-- Chip de prioridad -->
<span class="inline-flex items-center gap-1.5 rounded-full bg-danger-soft text-danger-strong px-2.5 py-0.5 text-xs font-medium">
  <span class="size-1.5 rounded-full bg-priority-alta"></span> Alta
</span>

<!-- Ítem de navegación activo (barra lateral ink) -->
<a class="block bg-ink-3 text-bone border-l-[3px] border-brand-400 px-4 py-2 no-underline">Tickets</a>
```

---

## 13. Checklist para la IA antes de entregar UI

- [ ] ¿Todos los colores salen de tokens (sin hex sueltos, sin `slate-*`/`gray-*`/`black`)?
- [ ] ¿Hay un solo botón primario por vista?
- [ ] ¿Ningún error/urgencia usa `primary`?
- [ ] ¿Cada estado/prioridad/SLA tiene texto además de color?
- [ ] ¿Texto sobre fondos de color cumple AA (blanco sobre sólido; `-strong` sobre `-soft`)?
- [ ] ¿Sobre `ink` el acento es `brand-400` y el texto `bone`/`bone-dim`?
- [ ] ¿Los componentes Material se ven con la marca (nada azul)?
