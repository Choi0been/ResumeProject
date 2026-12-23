import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

const proxy = {
  "/api": {
    target: process.env.API_PROXY_TARGET || "http://127.0.0.1:8080",
    changeOrigin: false,
  },
};

export default defineConfig({
  plugins: [vue()],
  server: {
    proxy,
    fs: {
      deny: [
        "**/.local/**",
        "**/backend/**",
        "**/.env",
        "**/.env.*",
        "**/.git/**",
        "**/*.{crt,pem}",
      ],
    },
    watch: { ignored: ["**/backend/**", "**/.local/**"] },
  },
  preview: { proxy },
});
