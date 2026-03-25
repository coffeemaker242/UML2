import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// Configuration Vite :
// - plugin React
// - alias '@' -> dossier src pour des imports plus lisibles
// - serveur de dev accessible depuis le reseau local
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  server: { host: '0.0.0.0', port: 5173 },
});