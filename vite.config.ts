import inertia from '@inertiajs/vite';
import { wayfinder } from '@laravel/vite-plugin-wayfinder';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import { defineConfig, lazyPlugins } from 'vite-plus';

export default defineConfig({
  plugins: lazyPlugins(() => [
    laravel({
      input: ['resources/css/app.css', 'resources/js/app.tsx'],
      refresh: true,
    }),
    // Only this machine may ask the SSR server for anything: By default it listens on every
    // network interface, and its /shutdown takes no password. The port is Inertia's own.
    inertia({ ssr: { host: '127.0.0.1', port: 13714 } }),
    react({ compiler: true }),
    tailwindcss(),
    wayfinder({
      formVariants: true,
    }),
  ]),
  build: {
    rolldownOptions: {
      checks: {
        // Every build says Wayfinder's buildStart is slow: It runs `php artisan
        // wayfinder:generate` (the generated routes aren't in Git), which takes a second or
        // two. Expected and unavoidable, so the report is only noise in deploy logs.
        bundlerTimings: false,
      },
    },
  },
  server: {
    watch: {
      ignored: ['**/.agents/**', '**/.claude/**', '**/.cursor/**', '**/.junie/**', '**/vendor/**'],
    },
  },
  lint: {
    ignorePatterns: [
      'vendor/**',
      'node_modules/**',
      'public/**',
      'bootstrap/ssr/**',
      'resources/js/actions/**',
      'resources/js/routes/**',
      'resources/js/wayfinder/**',
    ],
    // The list replaces Oxlint's own, which has the first three.
    plugins: ['typescript', 'unicorn', 'oxc', 'react', 'jsx-a11y'],
    rules: {
      // Not among the rules that a plugin turns on by itself.
      'react/rules-of-hooks': 'error',
      // Advice for the React Compiler on code that is meant as it is: a clock that starts in an
      // effect, so that the server's page and the browser's first one are the same, or a height
      // set on an element.
      'react/immutability': 'off',
      'react/purity': 'off',
      'react/refs': 'off',
      'react/set-state-in-effect': 'off',
      // Safari doesn't call a list without bullets a list unless its role says so.
      'jsx-a11y/no-redundant-roles': 'off',
      // An <output> or <img> can't stand in for every status text and drawing.
      'jsx-a11y/prefer-tag-over-role': 'off',
      // Only where the form is what the page, or the button that opened it, is for.
      'jsx-a11y/no-autofocus': 'off',
    },
    options: {
      denyWarnings: true,
      typeAware: true,
    },
  },
  fmt: {
    semi: true,
    singleQuote: true,
    trailingComma: 'all',
    bracketSpacing: true,
    arrowParens: 'always',
    singleAttributePerLine: false,
    htmlWhitespaceSensitivity: 'css',
    embeddedLanguageFormatting: 'auto',
    printWidth: 120,
    tabWidth: 2,
    endOfLine: 'lf',
    // public/showcase holds finished pages, copied from the products' own repositories.
    ignorePatterns: ['composer.json', 'public/showcase/**'],
    sortTailwindcss: {
      functions: ['clsx', 'cn', 'cva'],
      entryPoint: 'resources/css/app.css',
    },
    overrides: [
      {
        files: ['**/*.md'],
        options: {
          proseWrap: 'preserve',
        },
      },
      {
        // PHP tooling files use four spaces, like the PHP code (see .editorconfig).
        files: ['**/pint.json'],
        options: {
          tabWidth: 4,
        },
      },
    ],
  },
});
