import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
export default [
  { ignores: ['dist'] },
  js.configs.recommended,
  { files: ['api/**/*.js', 'scripts/**/*.mjs', 'vite.config.js'], languageOptions: { globals: globals.node } },
  { files: ['**/*.{js,jsx}'], languageOptions: { ecmaVersion: 2022, globals: globals.browser, parserOptions: { ecmaVersion: 'latest', ecmaFeatures: { jsx: true }, sourceType: 'module' } }, plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh }, rules: { ...reactHooks.configs.flat.recommended.rules, ...reactRefresh.configs.vite.rules, 'react-hooks/set-state-in-effect': 'off', 'react-refresh/only-export-components': 'off', 'react-hooks/exhaustive-deps': 'off', 'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]' }] } }
];
