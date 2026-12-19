import express from "express";
import type { NextFunction, Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import { apiRouter } from "./routes/invoices.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const PORT = Number(process.env.PORT) || 5000;
const IS_PRODUCTION = process.env.NODE_ENV === "production";

async function startServer() {
  const app = express();

  app.use(express.json({ limit: "1mb" }));

  // Handle malformed JSON request bodies cleanly
  app.use(
    (
      err: Error & { status?: number; type?: string },
      _req: Request,
      res: Response,
      next: NextFunction
    ) => {
      if (err.type === "entity.parse.failed") {
        res.status(400).json({ error: "Invalid JSON payload." });
        return;
      }
      next(err);
    }
  );

  // API routes
  app.use("/api", apiRouter);

  // Return clean JSON 404 for unknown /api/* paths
  app.use("/api", (_req: Request, res: Response) => {
    res.status(404).json({ error: "API endpoint not found." });
  });

  if (IS_PRODUCTION) {
    const distDir = path.join(ROOT_DIR, "dist");
    app.use(express.static(distDir));
    app.get("/{*splat}", (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      root: ROOT_DIR,
      server: {
        middlewareMode: true,
        allowedHosts: true,
        watch: {
          ignored: ["**/.cache/**"],
        },
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  // Global fallback error handler
  app.use(
    (err: Error, _req: Request, res: Response, _next: NextFunction) => {
      console.error("Unhandled server error:", err);
      res.status(500).json({ error: "Internal server error." });
    }
  );

  app.listen(PORT, "0.0.0.0", () => {
    console.log(
      `FinGuard AI server running on http://0.0.0.0:${PORT} (${
        IS_PRODUCTION ? "production" : "development + Vite HMR"
      })`
    );
  });
}

startServer().catch((err) => {
  console.error("Failed to start FinGuard AI server:", err);
  process.exit(1);
});
