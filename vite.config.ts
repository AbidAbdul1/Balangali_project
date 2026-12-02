import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import { installTailwindScannerPatch } from './src/server/patchTailwind.ts';

// Ensure Tailwind scanner detects all utility classes on Windows
installTailwindScannerPatch();

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname || '.', '.'),
      },
    },
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              { name: 'leaflet-vendor', test: /node_modules[\\/]leaflet/ },
              { name: 'd3-vendor', test: /node_modules[\\/]d3/ },
              { name: 'motion-vendor', test: /node_modules[\\/](motion|framer-motion)/ },
              { name: 'lucide-vendor', test: /node_modules[\\/]lucide-react/ },
              { name: 'react-vendor', test: /node_modules[\\/](react|react-dom|scheduler)/ },
            ],
          },
        },
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
