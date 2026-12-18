// Reglas de Expo (incluye react-hooks). Los errores de hooks rompen la app de verdad; el resto avisa.
module.exports = {
  root: true,
  extends: ['expo'],
  overrides: [{ files: ['scripts/**'], rules: { 'expo/no-dynamic-env-var': 'off' } }],
  ignorePatterns: ['dist*', 'node_modules', 'supabase/functions', 'scripts/intro', '*.cjs', 'e2e'],
  rules: {
    'react-hooks/exhaustive-deps': 'warn',
    // Estilo: el código existente mezcla ambas formas y no afectan al comportamiento.
    '@typescript-eslint/array-type': 'off',
    'import/first': 'off',
  },
};
