import { defineConfig, loadEnv } from "vite";
import vue from "@vitejs/plugin-vue";

const proxy = {
  "/api": {
    target: process.env.API_PROXY_TARGET || "http://127.0.0.1:8080",
    changeOrigin: false,
  },
};

function apiBaseUrl(mode) {
  const { VITE_API_BASE_URL } = loadEnv(
    mode,
    import.meta.dirname,
    "VITE_API_BASE_URL",
  );
  const base = VITE_API_BASE_URL?.trim().replace(/\/+$/, "");
  if (!base) {
    if (process.env.NETLIFY === "true") {
      console.warn(
        "VITE_API_BASE_URL 미설정: 브라우저 전용 모드로 빌드합니다. 로그인과 AI 생성은 비활성화됩니다.",
      );
    }
    return "";
  }
  if (base === "/api" && process.env.NETLIFY !== "true") return base;
  const url = new URL(base);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    (process.env.NETLIFY === "true" && local) ||
    (url.protocol !== "https:" && !(local && url.protocol === "http:"))
  ) {
    throw new Error(
      "VITE_API_BASE_URL에는 외부에서 접근 가능한 Spring Boot HTTPS 주소를 입력하세요.",
    );
  }
  return url.pathname === "/" ? url.origin + "/api" : base;
}

export default defineConfig(({ mode }) => ({
  define: {
    "import.meta.env.VITE_API_BASE_URL": JSON.stringify(apiBaseUrl(mode)),
  },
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
}));
