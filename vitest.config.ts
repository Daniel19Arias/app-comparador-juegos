import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: {
    // Los adaptadores importan lib/http, que usa react-native: en tests se sustituye por un stub.
    alias: { 'react-native': path.resolve(__dirname, 'src/lib/__tests__/react-native-stub.ts') },
  },
  test: { include: ['src/**/*.test.ts'] },
});
