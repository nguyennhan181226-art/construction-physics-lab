import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import fs from "node:fs";
import path from "node:path";

// Dev-only endpoint POST /__vcpl/save { dir: "labs" | "golden", files: { "<name>.json": <object> } }
// used by the in-app tools to write lab manifests and golden reference files into the project.
// Never part of the production build; only two directories, only *.json names.
const DIRS = { labs: "labs", golden: "core/golden" };
const devSave = {
  name: "vcpl-dev-save",
  apply: "serve",
  configureServer(server) {
    server.middlewares.use("/__vcpl/save", (req, res) => {
      if (req.method !== "POST") { res.statusCode = 405; return res.end(); }
      let body = "";
      req.on("data", (c) => { body += c; if (body.length > 20e6) req.destroy(); });
      req.on("end", () => {
        try {
          const { dir, files } = JSON.parse(body), sub = DIRS[dir];
          if (!sub) throw new Error("dir không hợp lệ");
          const root = path.resolve(server.config.root, sub); fs.mkdirSync(root, { recursive: true });
          let n = 0;
          for (const [name, obj] of Object.entries(files)) {
            if (!/^[\w.-]+\.json$/.test(name)) throw new Error(`tên tệp không hợp lệ: ${name}`);
            fs.writeFileSync(path.join(root, name), JSON.stringify(obj, null, 1) + "\n"); n++;
          }
          res.setHeader("content-type", "application/json"); res.end(JSON.stringify({ ok: true, n }));
        } catch (e) { res.statusCode = 400; res.end(JSON.stringify({ ok: false, error: e.message })); }
      });
    });
  }
};

// build → dist/index.html: one self-contained offline file (three.js, fonts, CSS inlined)
export default defineConfig({
  plugins: [viteSingleFile(), devSave],
  build: { assetsInlineLimit: 100_000_000, chunkSizeWarningLimit: 5000 },
  server: { port: 5173 },
});
