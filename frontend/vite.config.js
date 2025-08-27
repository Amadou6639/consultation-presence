import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // Redirige les requêtes de /api vers le backend
      "/api": {
        target: "http://localhost:3001", // Assurez-vous que c'est le bon port pour votre backend
        changeOrigin: true,
      },
      // Proxy pour les avatars et autres uploads
      "/uploads": {
        target: "http://localhost:3001",
        changeOrigin: true,
      },
    },
  },
});
