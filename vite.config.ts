import { defineConfig } from 'vitest/config';
import pyodideAssets from 'crypto-lab-hidden-bit/vite-pyodide';
import pythonKit from 'crypto-lab-hidden-bit/vite-python-kit';

export default defineConfig({
  base: '/crypto-lab-reshare-circle/',
  worker: { format: 'es' as const },
  plugins: [
    pyodideAssets(),
    pythonKit({ directory: 'python', fileName: 'reshare-circle-python-kit.zip', prefix: 'reshare-circle-python-kit' }),
  ],
  build: {
    target: 'es2022',
  },
  test: {
    include: ['src/**/*.test.ts'],
    // Real 2048-bit group exponentiations (RFC 3526) are slow in BigInt;
    // the full-verification refresh tests legitimately take > 5 s.
    testTimeout: 120000,
  },
});
