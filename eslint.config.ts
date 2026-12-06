import javascript from '@eslint/js';
import { defineConfig } from 'eslint/config';
import unicorn from 'eslint-plugin-unicorn';
import globals from 'globals';
import typescriptEslint from 'typescript-eslint';

// Short words that are whole English words, not abbreviations.
const allowedShortNames = ['id', 'to', 'of', 'on', 'at', 'by', 'in', 'is', 'as', 'or', 'up', 'ok'];

export default defineConfig(
  {
    ignores: ['node_modules/', 'playwright-report/', 'test-results/', 'blob-report/', '.vitest/'],
  },
  javascript.configs.recommended,
  typescriptEslint.configs.strictTypeChecked,
  typescriptEslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      globals: globals.node,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: { unicorn },
    linterOptions: {
      reportUnusedDisableDirectives: 'error',
    },
    rules: {
      // Full names: no single letters, no abbreviations.
      // Property names are not checked: tools fix many of them (testDir, outputDir, tsconfigRootDir).
      'id-length': ['error', { min: 3, exceptions: allowedShortNames, properties: 'never' }],
      'unicorn/name-replacements': ['error', { checkProperties: false, checkFilenames: true }],
      '@typescript-eslint/naming-convention': [
        'error',
        { selector: 'default', format: ['camelCase'], leadingUnderscore: 'forbid', trailingUnderscore: 'forbid' },
        { selector: 'variable', modifiers: ['const', 'global'], format: ['camelCase', 'UPPER_CASE'] },
        { selector: 'typeLike', format: ['PascalCase'] },
        { selector: 'import', format: ['camelCase', 'PascalCase'] },
        { selector: ['objectLiteralProperty', 'typeProperty'], modifiers: ['requiresQuotes'], format: null },
      ],
      // No escape hatches.
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  {
    // Wire types mirror the API's JSON field names exactly (snake_case). Only these files may use them.
    files: ['src/api/wire/**/*.ts'],
    rules: {
      '@typescript-eslint/naming-convention': [
        'error',
        { selector: 'default', format: ['camelCase'], leadingUnderscore: 'forbid', trailingUnderscore: 'forbid' },
        { selector: 'typeLike', format: ['PascalCase'] },
        { selector: ['objectLiteralProperty', 'typeProperty'], format: ['snake_case'] },
      ],
    },
  },
  {
    // Configuration files are plain JavaScript or TypeScript run by tools, outside the type-checked project.
    files: ['**/*.js', '**/*.mjs'],
    extends: [typescriptEslint.configs.disableTypeChecked],
  },
);
