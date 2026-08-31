/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(() => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    css: false,
    // Timezone fixo: date-time-utils formata hora local, sem isso os testes
    // quebram em maquina com outro fuso.
    env: {
      TZ: "America/Sao_Paulo",
    },
    coverage: {
      provider: "v8",
      exclude: [
        "src/components/ui/**",
        "src/types/**",
        "src/test/**",
        "**/*.d.ts",
        "**/*.config.*",
        "dist/**",
        "supabase/functions/**/index.ts",
      ],
    },
  },
}));
