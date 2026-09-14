import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Pré-bundler axios au démarrage pour éviter que la 1ère requête déclenche
  // une découverte de dépendance + rechargement complet (qui annule le login)
  optimizeDeps: {
    include: ['axios']
  }
});
