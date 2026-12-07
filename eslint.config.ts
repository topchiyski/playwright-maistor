import javascript from '@eslint/js';
import { defineConfig } from 'eslint/config';
import unicorn from 'eslint-plugin-unicorn';
import globals from 'globals';
import typescriptEslint from 'typescript-eslint';

// Short words that are whole English words, not abbreviations.
const allowedShortNames = ['id', 'to', 'of', 'on', 'at', 'by', 'in', 'is', 'as', 'or', 'up', 'ok'];

export default defineConfig(
  {
    // .features-gen/ holds the test files playwright-bdd generates from the feature files.
    ignores: [
      'node_modules/',
      'playwright-report/',
      'test-results/',
      'blob-report/',
      '.vitest/',
      '.features-gen/',
      'site/',
      'reports/',
      'guide/.vitepress/cache/',
      'guide/.vitepress/dist/',
    ],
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
      // The rule's default list would shorten "configuration" to "config"; we keep the full word.
      'unicorn/name-replacements': [
        'error',
        { checkProperties: false, checkFilenames: true, replacements: { configuration: false } },
      ],
      '@typescript-eslint/naming-convention': [
        'error',
        { selector: 'default', format: ['camelCase'], leadingUnderscore: 'forbid', trailingUnderscore: 'forbid' },
        { selector: 'variable', modifiers: ['const', 'global'], format: ['camelCase', 'UPPER_CASE'] },
        { selector: 'typeLike', format: ['PascalCase'] },
        { selector: 'import', format: ['camelCase', 'PascalCase'] },
        { selector: ['objectLiteralProperty', 'typeProperty'], modifiers: ['requiresQuotes'], format: null },
        // Environment variable names are fixed by the environment, like process.env itself.
        { selector: 'objectLiteralProperty', filter: { regex: '^(TOOLSHOP|XRAY|SITE_CHECK)_[A-Z_]+$', match: true }, format: null },
        // Gherkin's own step keywords, as playwright-bdd names them; only these three names.
        { selector: 'variable', filter: { regex: '^(Given|When|Then)$', match: true }, format: ['PascalCase'] },
        // VitePress's own theme key for the page layout (guide/.vitepress/theme); only this name.
        { selector: 'objectLiteralProperty', filter: { regex: '^Layout$', match: true }, format: ['PascalCase'] },
      ],
      // No escape hatches.
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  {
    // Wire types mirror the API's JSON field names exactly (snake_case). Only files in a wire folder may use them.
    files: ['**/wire/**/*.ts'],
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
    // Plain JavaScript sits outside the type-checked project.
    files: ['**/*.js', '**/*.mjs'],
    extends: [typescriptEslint.configs.disableTypeChecked],
  },
  {
    // The local self-test shop's script runs in the browser.
    files: ['self-test-site/pages/**/*.js'],
    languageOptions: { globals: globals.browser, sourceType: 'script' },
  },
);
