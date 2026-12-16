import path from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const here = path.dirname(fileURLToPath(import.meta.url));

// Build confiné Zeyluna AI : aucun serveur upstream, aucune ressource
// externe. Un seul chunk JS et un seul CSS, assets (police, recettes)
// intégrés en data URI : le rendu peut ensuite être emballé en un
// HTML autonome ouvrable sur téléphone, sans assets séparés perdus
// par l'aperçu fichier (cause du noir/blanc 0.11.0).
export default defineConfig({
  root: here,
  base: "./",
  plugins: [react()],
  server: { host: "127.0.0.1", port: 5173, strictPort: false },
  build: {
    outDir: path.resolve(here, "dist"),
    emptyOutDir: true,
    sourcemap: false,
    assetsInlineLimit: 100_000_000,
    cssCodeSplit: false,
    chunkSizeWarningLimit: 4096,
    rollupOptions: {
      output: { inlineDynamicImports: true },
    },
  },
});
