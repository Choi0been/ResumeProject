import { defineConfig, loadEnv } from "vite";
import vue from "@vitejs/plugin-vue";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { draft, DraftError } from "./draft.server.js";

function api(server) {
  const env = loadEnv(server.config.mode, server.config.envDir, "GMS_KEY");
  server.middlewares.use("/api", async (req, res) => {
    res.setHeader("Content-Type", "application/json");
    const send = (value) => res.end(JSON.stringify(value));
    const key = req.headers["x-demo"];
    if (!/^[a-f0-9-]{36}$/.test(key)) {
      res.statusCode = 403;
      return send(null);
    }
    const path = ".local/" + key + ".json";
    try {
      let body = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 2000000) throw Error();
      }
      if (req.url === "/draft" && req.method === "POST") {
        try {
          return send(await draft(JSON.parse(body), env));
        } catch (error) {
          res.statusCode = 502;
          return send({
            error:
              error instanceof DraftError
                ? error.message
                : "LLM 응답을 받지 못했습니다. 연결 상태와 서버 설정을 확인해 주세요.",
          });
        }
      }
      if (req.url === "/profile") {
        if (req.method === "GET")
          return send(JSON.parse(await readFile(path, "utf8")));
        if (req.method === "PUT") {
          const data = JSON.parse(body);
          await mkdir(".local", { recursive: true });
          await writeFile(path, JSON.stringify(data));
          return send(data);
        }
      }
      res.statusCode = 404;
    } catch (e) {
      if (e.code !== "ENOENT") res.statusCode = 400;
    }
    send(null);
  });
}
export default defineConfig({
  plugins: [
    vue(),
    { name: "demo", configureServer: api, configurePreviewServer: api },
  ],
  server: {
    fs: { deny: [".local/**", "**/.local/**", ".env", ".env.*", "**/.git/**"] },
  },
});
