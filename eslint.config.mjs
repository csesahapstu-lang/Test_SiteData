// ESLint flat config — Turing IT Job Solution
// Report-only for now: lint findings never block deploy or CI.
// Run: npx eslint .   (exit code is non-zero when errors are found;
// use `npx eslint . || true` in CI until the backlog is cleaned up.)
//
// Scope: hand-written JS only. Encoded bundles (*.dat), generated
// base64 assets and data JSON are ignored on purpose.

const browserGlobals = {
  window: 'readonly', document: 'readonly', navigator: 'readonly',
  location: 'readonly', history: 'readonly', console: 'readonly',
  localStorage: 'readonly', sessionStorage: 'readonly',
  indexedDB: 'readonly', caches: 'readonly',
  fetch: 'readonly', XMLHttpRequest: 'readonly', FormData: 'readonly',
  URL: 'readonly', URLSearchParams: 'readonly', Blob: 'readonly',
  File: 'readonly', FileReader: 'readonly', Image: 'readonly',
  Audio: 'readonly', Notification: 'readonly', alert: 'readonly',
  confirm: 'readonly', prompt: 'readonly',
  setTimeout: 'readonly', clearTimeout: 'readonly',
  setInterval: 'readonly', clearInterval: 'readonly',
  requestAnimationFrame: 'readonly', cancelAnimationFrame: 'readonly',
  MutationObserver: 'readonly', IntersectionObserver: 'readonly',
  ResizeObserver: 'readonly', CustomEvent: 'readonly', Event: 'readonly',
  HTMLElement: 'readonly', Element: 'readonly', Node: 'readonly',
  getComputedStyle: 'readonly', matchMedia: 'readonly',
  speechSynthesis: 'readonly', SpeechSynthesisUtterance: 'readonly',
  webkitSpeechRecognition: 'readonly', SpeechRecognition: 'readonly',
  MediaRecorder: 'readonly', crypto: 'readonly', performance: 'readonly',
  atob: 'readonly', btoa: 'readonly', TextEncoder: 'readonly',
  TextDecoder: 'readonly', AbortController: 'readonly',
  DOMParser: 'readonly', CSS: 'readonly', visualViewport: 'readonly',
  firebase: 'readonly',
};

const nodeGlobals = {
  process: 'readonly', Buffer: 'readonly', console: 'readonly',
  fetch: 'readonly', setTimeout: 'readonly', clearTimeout: 'readonly',
  setInterval: 'readonly', clearInterval: 'readonly',
  URL: 'readonly', URLSearchParams: 'readonly', TextEncoder: 'readonly',
  TextDecoder: 'readonly', AbortController: 'readonly',
  __dirname: 'readonly', __filename: 'readonly', module: 'readonly',
  require: 'readonly', exports: 'readonly',
};

// Real-bug rules = error. Style/noise-prone rules = warn, so the
// report stays readable while the existing backlog is worked down.
const rules = {
  'no-dupe-keys': 'error',
  'no-dupe-args': 'error',
  'no-duplicate-case': 'error',
  'no-unreachable': 'error',
  'no-self-assign': 'error',
  'no-self-compare': 'error',
  'use-isnan': 'error',
  'valid-typeof': 'error',
  'no-sparse-arrays': 'error',
  'no-unsafe-negation': 'error',
  'no-unsafe-optional-chaining': 'error',
  'no-const-assign': 'error',
  'no-func-assign': 'error',
  'no-import-assign': 'error',
  'no-obj-calls': 'error',
  'no-new-symbol': 'error',
  'no-this-before-super': 'error',
  'constructor-super': 'error',
  'getter-return': 'error',
  'no-async-promise-executor': 'error',
  'no-compare-neg-zero': 'error',
  'no-cond-assign': ['error', 'except-parens'],
  'no-constant-condition': ['warn', { checkLoops: false }],
  'no-control-regex': 'warn',
  'no-debugger': 'warn',
  'no-empty': ['warn', { allowEmptyCatch: true }],
  'no-ex-assign': 'warn',
  'no-extra-boolean-cast': 'warn',
  'no-fallthrough': 'warn',
  'no-irregular-whitespace': 'warn',
  'no-prototype-builtins': 'warn',
  'no-redeclare': 'warn',
  'no-regex-spaces': 'warn',
  'no-shadow-restricted-names': 'warn',
  'no-unexpected-multiline': 'warn',
  'no-unused-vars': ['warn', { args: 'none', ignoreRestSiblings: true, caughtErrors: 'none' }],
  'no-useless-catch': 'warn',
  'no-useless-escape': 'warn',
  'no-with': 'warn',
  'require-yield': 'warn',
  'eqeqeq': ['warn', 'smart'],
  'no-eval': 'warn',
  'no-implied-eval': 'warn',
  'no-new-func': 'warn',
  'no-var': 'off',
  'prefer-const': 'off',
};

export default [
  {
    ignores: [
      '**/*.dat',
      '**/*.b64.txt',
      'node_modules/**',
      'js/logo-anim.js',
    ],
  },
  {
    files: ['js/**/*.js', 'turing-splash.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'script',
      globals: browserGlobals,
    },
    rules,
  },
  {
    files: ['api/**/*.js', 'tools/**/*.mjs', 'eslint.config.mjs'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: nodeGlobals,
    },
    rules,
  },
];
