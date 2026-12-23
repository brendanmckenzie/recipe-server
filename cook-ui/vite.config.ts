import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // main.go embeds cook-ui/build
  build: { outDir: "build" },
  server: { port: 3000, proxy: { "/graphql": "http://localhost:8080" } },
});
