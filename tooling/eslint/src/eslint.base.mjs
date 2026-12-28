import comments from '@eslint-community/eslint-plugin-eslint-comments/configs';
import { fixupConfigRules } from '@eslint/compat';
import reactPlugin from '@eslint-react/eslint-plugin';
import eslint from '@eslint/js';
import nextPlugin from '@next/eslint-plugin-next';
import stylistic from '@stylistic/eslint-plugin';
import reactQuery from '@tanstack/eslint-plugin-query';
import importPlugin from 'eslint-plugin-import';
import jest from 'eslint-plugin-jest';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import perfectionist from 'eslint-plugin-perfectionist';
import prettier from 'eslint-plugin-prettier/recommended';
import promise from 'eslint-plugin-promise';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import useEffect from 'eslint-plugin-react-you-might-not-need-an-effect';
import regex from 'eslint-plugin-regexp';
import sonarjs from 'eslint-plugin-sonarjs';
import testingLibrary from 'eslint-plugin-testing-library';
import unicorn from 'eslint-plugin-unicorn';
import { defineConfig } from 'eslint/config';
import typescriptPlugin from 'typescript-eslint';

// TODO: eslint-plugin-react-native, @react-native/eslint-config, eslint-plugin-expo, eslint-plugin-react-perf

const configs = {
  languageOptions: {
    parser: typescriptPlugin.parser,
    parserOptions: { projectService: true },
  },
  ignores: ['dist', 'node_modules', 'build'],
};

const rules = {
  rules: {
    // plugin default overrides
    '@next/next/no-html-link-for-pages': 'off',
    'react/react-in-jsx-scope': 'off', // not needed with react 17+
    '@typescript-eslint/no-require-imports': 'off', // needed react native images
    '@stylistic/operator-linebreak': [
      'error',
      'after',
      { overrides: { '?': 'before', ':': 'before' } },
    ], // prettier
    '@stylistic/quote-props': ['error', 'as-needed'], // prettier
    '@stylistic/indent': 'off', // prettier
    '@stylistic/indent-binary-ops': 'off', // prettier
    '@stylistic/operator-linebreak': 'off', // prettier
    '@stylistic/jsx-wrap-multilines': 'off', // prettier
    '@stylistic/multiline-ternary': 'off', // prettier
    'unicorn/no-null': 'off', // needed for react jsx
    'react/jsx-filename-extension': 'off', // typescript
    'react/jsx-max-depth': 'off', // not needed
    'react/jsx-sort-props': 'off', // not needed
    'react/require-default-props': 'off', // undefined === false for props
    'unicorn/filename-case': 'off', // flip between camelCase and PascalCase
    'unicorn/prefer-module': 'off', // needed for react native images
    'no-magic-numbers': 'off',
    'one-var': 'off',
    'no-ternary': 'off',
    'sort-imports': 'off',
    'no-void': 'off',
    'no-undefined': 'off',
    'id-length': 'off',
    camelcase: 'off',
    'capitalized-comments': 'off',
    'sort-keys': 'off',
    'max-statements': 'off',
    'max-lines-per-function': 'off',
    'react/jsx-fragments': ['error', 'element'], // counter react/react-in-jsx-scope
    'jest/prefer-expect-assertions': 'off', // annoying
    'jest/require-hook': 'off',
    'jest/no-hooks': 'off',
    'testing-library/no-await-sync-events': 'off', // events are async in react native testing library 14
    'jest/no-untyped-mock-factory': 'off', // its fix requires mocking every export
    'unicorn/no-array-sort': 'off', // not supported in react native
    'unicorn/name-replacements': [
      'error',
      {
        allowList: { Ref: true, ref: true, refs: true },
        ignore: [/^ref$/i, /Ref$/],
        replacements: { application: false, applications: false }, // keep full words
      },
    ],
    'unicorn/consistent-boolean-name': 'off', // flags boolean-returning functions and params
    'unicorn/default-export-style': 'off', // define components first, then export default
    'unicorn/max-nested-calls': 'off', // zustand middleware composition
    'unicorn/single-line-block-comment-style': 'off', // keep single-line jsdoc
    // custom
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            group: ['@expo/vector-icons', '@expo/vector-icons/*'],
            message: 'Use the shared Icon component instead.',
          },
          {
            group: [
              '@hot-updater/*',
              '@react-native-firebase/*',
              '@sentry/*',
              '@supabase/*',
              'expo-notifications',
              'posthog-*',
              'react-native-purchases*',
              'resend',
            ],
            message: "Use the app's services instead.",
          },
          {
            group: [
              '@shared/services/*',
              '!@shared/services/check',
              '!@shared/services/testing',
            ],
            message: 'Set up vendors in src/services.ts only.',
          },
          {
            group: [
              'react-native-webview',
              'expo-audio',
              'expo-video',
              'react-native-video',
            ],
            message: 'Please use @mobile/components instead.',
          },
          {
            group: ['expo-audio'],
          },
        ],
        paths: [
          {
            name: 'node:console',
            message: 'Console is available globally, no need to import it.',
          },
          {
            name: 'react-native',
            importNames: [
              'View',
              'Text',
              'Button',
              'ScrollView',
              'SafeAreaView',
              'Image',
              'ScaledSize',
              'Image',
              'ImageBackground',
              'useWindowDimensions',
              'Alert',
              'KeyboardAvoidingView',
              'ActivityIndicator',
              'TouchableOpacity',
              'Pressable',
              'TouchableWithoutFeedback',
              'TextInput',
            ],
            message: 'Please from @mobile/components instead.',
          },
        ],
      },
    ],
    'perfectionist/sort-imports': ['error', { newlinesBetween: 0 }],
    'react/function-component-definition': [
      'error',
      {
        namedComponents: 'arrow-function',
        unnamedComponents: 'arrow-function',
      },
    ],
    '@typescript-eslint/consistent-type-definitions': ['error', 'type'],
    '@typescript-eslint/consistent-type-imports': [
      'error',
      {
        prefer: 'type-imports',
        fixStyle: 'inline-type-imports',
        disallowTypeAnnotations: false,
      },
    ],
    'sonarjs/no-hardcoded-passwords': 'off',
    'import/namespace': 'off', // needed for react native
    'import/no-unresolved': 'off', // handled by typescript
    'import/no-duplicates': 'off', // handled by typescript
    'no-restricted-syntax': [
      'error',
      {
        selector: 'ExportAllDeclaration',
        message:
          'Using `export *` is not allowed. Use explicit named exports instead for better tree shaking.',
      },
    ],
    // Hermes can't compile the `v` flag, so an app with one never starts.
    'require-unicode-regexp': ['error', { requireFlag: 'u' }],
    'regexp/require-unicode-sets-regexp': 'off',
    // re-enable in the future
    'no-continue': 'off',
    'sonarjs/no-misleading-array-reverse': 'off',
    'react/forbid-component-props': 'off',
    '@typescript-eslint/restrict-template-expressions': 'off', // annoying conversion
    '@typescript-eslint/no-misused-promises': 'off', // need to handle jsx function
    'sonarjs/todo-tag': 'off', // should make todos into tickets
    'no-use-before-define': 'off',
    'consistent-return': 'off',
    'no-warning-comments': 'off',
    complexity: 'off',
    // slow (TIMING=all npx eslint src --fix --stats -f json)
    'sonarjs/no-commented-code': 'off',
    'sonarjs/deprecation': 'off',
  },
};

// The only files that may import a vendor SDK or its adapter.
const vendorFiles = {
  files: ['**/src/data/client.ts', '**/src/providers/**', '**/src/services.ts'],
  rules: { 'no-restricted-imports': 'off' },
};

const testFiles = {
  files: ['**/__tests__/**'],
  rules: { '@typescript-eslint/unbound-method': 'off' }, // mocked methods are safe
};

export default defineConfig(
  // eslint
  eslint.configs.all,
  importPlugin.flatConfigs.recommended,
  importPlugin.flatConfigs.typescript,
  // testing
  jest.configs['flat/all'], // https://github.com/jest-community/eslint-plugin-jest
  testingLibrary.configs['flat/react'], // https://github.com/testing-library/eslint-plugin-testing-library
  // react (fixupConfigRules: eslint-plugin-react rules expect legacy context.getSourceCode on ESLint 10)
  ...fixupConfigRules([
    react.configs.flat['all'],
    react.configs.flat['jsx-runtime'], // https://github.com/jsx-eslint/eslint-plugin-react
  ]),
  reactHooks.configs.flat.recommended, // includes react compiler rules: https://react.dev/reference/eslint-plugin-react-hooks
  reactPlugin.configs['recommended-type-checked'], // https://github.com/Rel1cx/eslint-react
  reactRefresh.configs['recommended'], // https://github.com/ArnaudBarre/eslint-plugin-react-refresh
  useEffect.configs.recommended, // https://github.com/NickvanDyke/eslint-plugin-react-you-might-not-need-an-effect
  nextPlugin.configs.recommended, // https://nextjs.org/docs/app/api-reference/config/eslint
  nextPlugin.configs['core-web-vitals'], // https://nextjs.org/docs/app/api-reference/config/eslint
  // plugins
  reactQuery.configs['flat/recommended'], // https://tanstack.com/query/latest/docs/eslint/eslint-plugin-query
  sonarjs.configs['recommended'], // https://github.com/SonarSource/SonarJS
  unicorn.configs['recommended'], // https://github.com/sindresorhus/eslint-plugin-unicorn
  promise.configs['flat/recommended'], // https://github.com/eslint-community/eslint-plugin-promise
  regex.configs['flat/all'], // https://github.com/gmullerb/eslint-plugin-regex
  jsxA11y.flatConfigs['recommended'], // https://github.com/jsx-eslint/eslint-plugin-jsx-a11y
  comments['recommended'], // https://mysticatea.github.io/eslint-plugin-eslint-comments/
  // typescript
  typescriptPlugin.configs['strictTypeChecked'], // https://typescript-eslint.io/getting-started
  typescriptPlugin.configs['stylisticTypeChecked'],
  // styling
  stylistic.configs.customize({
    semi: true, // https://eslint.style/packages/default
    braceStyle: '1tbs',
    arrowParens: true,
    jsx: true,
  }),
  perfectionist.configs['recommended-natural'], // https://perfectionist.dev/
  prettier, // https://github.com/prettier/eslint-plugin-prettier
  configs,
  rules,
  vendorFiles,
  testFiles,
);
