import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
      // Accesibilidad: la web tiene que poder usarse con lector de pantalla
      jsxA11y.flatConfigs.strict,
    ],
    rules: {
      // Etiquetas que envuelven su campo con el texto anidado en varios span
      'jsx-a11y/label-has-associated-control': ['error', { depth: 4 }],
      // El cliente solo conoce de los servidores el JSON de su API, con sus propios tipos (src/botc/tipos)
      'no-restricted-imports': ['error', {
        patterns: [{ group: ['**/backend-*', '**/backend-*/**', '@lasecta/*'], message: 'El cliente no importa de los servidores: tipa el JSON con sus propios tipos (src/botc/tipos).' }],
      }],
    },
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
  },
])
