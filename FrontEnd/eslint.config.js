// @ts-check
/**
 * Configuración de ESLint (formato **flat config**, ESLint 9/10) del frontend
 * de SIGET.
 *
 * Combina tres fuentes de reglas:
 *
 * 1. **typescript-eslint** (`recommended` + `stylistic`): reglas base de
 *    TypeScript. Se usa el preset `stylistic` tal cual (no el `strict`) para
 *    no bloquear el desarrollo con reglas que exigen tipos explícitos o
 *    modificadores de acceso en cada miembro.
 * 2. **angular-eslint**: reglas de Angular para TypeScript
 *    (`@angular-eslint/...`) y para plantillas HTML (`@angular-eslint/template/...`),
 *    incluidas las reglas de accesibilidad.
 * 3. **eslint-plugin-tailwindcss** (`recommended`): orden de clases y clases
 *    no válidas de Tailwind CSS v4.
 * 4. **eslint-plugin-sonarjs** (`recommended`): "code smells" que alimentan el
 *    Quality Gate de SonarQube (0 bugs, duplicación < 3 %).
 *
 * Para instalar las dependencias:
 *
 * ```bash
 * npm install --save-dev eslint@^10 @angular-eslint/schematics@^22.8.0 \
 *   @angular-eslint/builder@^22.8.0 @angular-eslint/eslint-plugin@^22.8.0 \
 *   @angular-eslint/eslint-plugin-template@^22.8.0 @angular-eslint/template-parser@^22.8.0 \
 *   typescript-eslint@^8.75.0 eslint-plugin-tailwindcss@^4.4.0 eslint-plugin-sonarjs@^4.2.3
 * ```
 *
 * El target `lint` de `angular.json` lo añade `ng add @angular-eslint/schematics`.
 */

const eslint = require('@eslint/js');
const tseslint = require('typescript-eslint');
const angularTsPlugin = require('@angular-eslint/eslint-plugin');
const angularTemplatePlugin = require('@angular-eslint/eslint-plugin-template');
const angularTemplateParserBase = require('@angular-eslint/template-parser');
const sonarjs = require('eslint-plugin-sonarjs');

/**
 * Plugin de Tailwind CSS.
 *
 * Se carga de forma **opcional**: si el paquete no está instalado, el lint
 * sigue funcionando (sólo se pierden las reglas de Tailwind) en lugar de
 * romper el arrastre de `eslint.config.js`.
 */
let tailwindPlugin = null;
try {
  tailwindPlugin = require('eslint-plugin-tailwindcss');
} catch {
  console.warn(
    '[eslint] "eslint-plugin-tailwindcss" no está instalado: se omiten las reglas de Tailwind.',
  );
}

/**
 * Parser de plantillas Angular.
 *
 * Se expone sólo `meta` y `parseForESLint` (igual que hace el paquete
 * `angular-eslint`), que es lo que ESLint necesita para analizar ficheros
 * `.html` con la sintaxis de las plantillas de Angular.
 */
const templateParser = {
  meta: angularTemplateParserBase.meta,
  parseForESLint: angularTemplateParserBase.parseForESLint,
};

/**
 * Procesador que extrae las plantillas *inline* (`template: '...'`) de los
 * componentes Angular y las analiza como si fueran ficheros `.html`.
 *
 * El proyecto usa ficheros `.html` separados, así que el procesador no
 * encuentra ninguna plantilla inline que extraer: no molesta.
 */
const inlineTemplateProcessor = angularTemplatePlugin.processors['extract-inline-html'];

/**
 * Reglas recomendadas de Angular para TypeScript.
 *
 * Equivalen a `angular-eslint/ts-recommended` (el paquete `angular-eslint` es
 * un agregador que no se instala aquí, así que se replican sus reglas).
 * Todas son de estilo/buenas prácticas de Angular y **no** requieren
 * información de tipos.
 */
const ANGULAR_TS_RECOMMENDED_RULES = {
  '@angular-eslint/contextual-lifecycle': 'error',
  '@angular-eslint/no-empty-lifecycle-method': 'error',
  '@angular-eslint/no-input-rename': 'error',
  '@angular-eslint/no-inputs-metadata-property': 'error',
  '@angular-eslint/no-output-native': 'error',
  '@angular-eslint/no-output-on-prefix': 'error',
  '@angular-eslint/no-output-rename': 'error',
  '@angular-eslint/no-outputs-metadata-property': 'error',
  '@angular-eslint/prefer-inject': 'error',
  '@angular-eslint/prefer-on-push-component-change-detection': 'error',
  '@angular-eslint/prefer-standalone': 'error',
  '@angular-eslint/use-pipe-transform-interface': 'error',
  '@angular-eslint/use-lifecycle-interface': 'warn',
};

/** Reglas recomendadas de Angular para plantillas (`@angular-eslint/template`). */
const ANGULAR_TEMPLATE_RECOMMENDED_RULES = {
  '@angular-eslint/template/banana-in-box': 'error',
  '@angular-eslint/template/eqeqeq': 'error',
  '@angular-eslint/template/no-negated-async': 'error',
  '@angular-eslint/template/prefer-control-flow': 'error',
};

/** Reglas de accesibilidad de las plantillas Angular. */
const ANGULAR_TEMPLATE_ACCESSIBILITY_RULES = {
  '@angular-eslint/template/alt-text': 'error',
  '@angular-eslint/template/click-events-have-key-events': 'error',
  '@angular-eslint/template/elements-content': 'error',
  '@angular-eslint/template/interactive-supports-focus': 'error',
  '@angular-eslint/template/label-has-associated-control': 'error',
  '@angular-eslint/template/mouse-events-have-key-events': 'error',
  '@angular-eslint/template/no-autofocus': 'error',
  '@angular-eslint/template/no-distracting-elements': 'error',
  '@angular-eslint/template/role-has-required-aria': 'error',
  '@angular-eslint/template/table-scope': 'error',
  '@angular-eslint/template/valid-aria': 'error',
};

/**
 * Reglas de Tailwind CSS v4.
 *
 * Las que dependen del tema resuelto (`no-custom-classname`,
 * `no-contradicting-classname`) se quedan en `warn`: si el tema no se puede
 * cargar avisan en lugar de romper el pipeline, y se pueden subir a `error`
 * cuando la ruta del tema (`settings.tailwindcss.cssConfigPath`) esté
 * confirmada.
 */
const TAILWIND_RULES = {
  'tailwindcss/classnames-order': 'warn',
  'tailwindcss/enforces-canonical-classname': 'warn',
  'tailwindcss/enforces-negative-arbitrary-values': 'warn',
  'tailwindcss/enforces-shorthand': 'warn',
  'tailwindcss/important-modifier-suffix': 'warn',
  'tailwindcss/no-arbitrary-value': 'off',
  'tailwindcss/no-custom-classname': 'warn',
  'tailwindcss/no-contradicting-classname': 'warn',
  'tailwindcss/no-unnecessary-arbitrary-value': 'warn',
};

module.exports = tseslint.config(
  {
    // Ficheros que no se analizan: artefactos de build, caché, dependencias y
    // el informe de cobertura.
    ignores: ['dist/**', '.angular/**', 'node_modules/**', 'coverage/**', '**/*.d.ts'],
  },
  {
    // --- TypeScript ---------------------------------------------------------
    name: 'siget/typescript',
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      ...tseslint.configs.recommended,
      ...tseslint.configs.stylistic,
    ],
    processor: inlineTemplateProcessor,
    plugins: {
      '@angular-eslint': angularTsPlugin,
    },
    rules: {
      ...ANGULAR_TS_RECOMMENDED_RULES,

      // Selectores con prefijo `app-` (convención del proyecto).
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: 'app', style: 'kebab-case' },
      ],
      '@angular-eslint/directive-selector': [
        'error',
        { type: 'attribute', prefix: 'app', style: 'camelCase' },
      ],

      // Sin `any`: los modelos de `shared/models/` son la fuente de verdad de
      // los tipos del dominio.
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],

      // Requiere información de tipos (configuración *type-checked*), que este
      // proyecto no usa. Se deja explícito para que nadie lo active sin
      // revisar el impacto en el tiempo de compilación del lint.
      '@typescript-eslint/no-unnecessary-condition': 'off',
    },
  },
  {
    // --- Plantillas Angular -------------------------------------------------
    name: 'siget/templates',
    files: ['**/*.html'],
    // `src/index.html` es la página anfitriona, no una plantilla de componente.
    ignores: ['src/index.html'],
    plugins: {
      '@angular-eslint/template': angularTemplatePlugin,
    },
    languageOptions: {
      parser: templateParser,
    },
    rules: {
      ...ANGULAR_TEMPLATE_RECOMMENDED_RULES,
      ...ANGULAR_TEMPLATE_ACCESSIBILITY_RULES,
    },
  },
  {
    // --- Tailwind CSS --------------------------------------------------------
    // Orden de las clases, clases inexistentes y valores arbitrarios
    // innecesarios.
    //
    // Limitación conocida y documentada: `eslint-plugin-tailwindcss` analiza
    // clases en ficheros JS/TS/JSX/Vue/Svelte; **no** en las plantillas
    // `.html` de Angular, porque su AST no implementa
    // `defineTemplateBodyVisitor` ni los nodos `JSXAttribute`/`VAttribute` que
    // el plugin utiliza para recoger las clases. En este proyecto el estilo
    // vive en las plantillas, así que estas reglas cubren sólo las clases
    // embebidas en el TypeScript. Para las plantillas, las garantías vienen
    // del compilador de Tailwind (una clase inexistente no genera CSS) y del
    // resto de reglas de plantillas de Angular.
    name: 'siget/tailwind',
    ...(tailwindPlugin ? tailwindPlugin.configs.recommended : {}),
    files: ['**/*.ts'],
    settings: {
      tailwindcss: {
        // Fichero CSS donde se declara el tema de Tailwind (`@theme`). Es el
        // punto de entrada de estilos del proyecto (`src/styles.css`).
        cssConfigPath: 'src/styles.css',
        // Atributos donde se buscan clases.
        attributes: ['class', 'className', 'ngClass', '@apply'],
        // Funciones auxiliares que devuelven clases (por ejemplo `cn()`).
        functions: ['classnames', 'classNames', 'clsx', 'cn', 'twMerge', 'twJoin'],
      },
    },
    // Si el plugin no está instalado no se referencian sus reglas: ESLint
    // fallaría con "rule not found" si se activaran sin el plugin.
    rules: tailwindPlugin ? { ...TAILWIND_RULES } : {},
  },
  {
    // --- Ficheros de prueba --------------------------------------------------
    // Los tests quedan fuera de las reglas de estilo (usan dobles con tipado
    // laxo, funciones vacías y variables descartadas), pero **no** se excluyen
    // de `sonarjs`: SonarQube debe analizar también los tests.
    name: 'siget/specs',
    files: ['**/*.spec.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-empty-function': 'off',
      '@typescript-eslint/no-unsafe-function-type': 'off',
      'no-empty-function': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      // Las reglas de Tailwind son de estilo: tampoco se aplican a los tests.
      ...(tailwindPlugin
        ? Object.fromEntries(Object.keys(TAILWIND_RULES).map((rule) => [rule, 'off']))
        : {}),
    },
  },
  {
    // --- SonarJS (code smells para el Quality Gate) --------------------------
    // Se aplica **después** de los bloque anteriores, de modo que también
    // analiza los ficheros `*.spec.ts`.
    ...sonarjs.configs.recommended,
    name: 'siget/sonarjs',
    files: ['**/*.ts'],
  },
);
