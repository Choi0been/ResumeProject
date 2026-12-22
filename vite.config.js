import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { draft } from "./model.js";

function api(server) {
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
      if (req.url === "/draft" && req.method === "POST")
        return send(draft(JSON.parse(body)));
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
