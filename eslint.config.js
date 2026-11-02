// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'android/*', 'ios/*'],
  },
  {
    // Resolve the `@/` alias from jsconfig.json, as Metro does.
    settings: {
      'import/resolver': { typescript: { project: './jsconfig.json' } },
    },
  },
]);
