import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import pg from "pg";

import appointmentRoutes from "./routes/appointmentRoutes.js";
import { pool } from "./db/pool.js";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3000);

function log(level, event, fields = {}) {
  const entry = JSON.stringify({
    timestamp: new Date().toISOString(),
    level,
    service: "VetBook API",
    event,
    ...fields,
  });

  if (level === "error") {
    console.error(entry);
  } else {
    console.log(entry);
  }
}

app.disable("x-powered-by");

app.use((req, res, next) => {
  const startedAt = performance.now();
  const method = req.method;
  const path = req.path;

  res.on("finish", () => {
    log("info", "http_request", {
      method,
      path,
      statusCode: res.statusCode,
      durationMs: Number(
        (performance.now() - startedAt).toFixed(2)
      ),
    });
  });

  next();
});

app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/health", async (req, res) => {
  const startedAt = performance.now();

  const client = new pg.Client({
    connectionString: process.env.DATABASE_URL,
    ssl: pool.options.ssl,
    connectionTimeoutMillis: 3000,
    query_timeout: 3000,
    statement_timeout: 3000,
    application_name: "vetbook-health",
  });

  res.setHeader("Cache-Control", "no-store");

  try {
    await client.connect();
    await client.query("SELECT 1");

    res.status(200).json({
      status: "UP",
      service: "VetBook API",
      database: "UP",
      checkedAt: new Date().toISOString(),
      durationMs: Number(
        (performance.now() - startedAt).toFixed(2)
      ),
    });
  } catch (error) {
    log("error", "health_check_failed", {
      errorCode: String(error.code || error.name || "UNKNOWN"),
    });

    res.status(500).json({
      status: "DOWN",
      service: "VetBook API",
      database: "DOWN",
      checkedAt: new Date().toISOString(),
    });
  } finally {
    await client.end().catch(() => {});
  }
});

app.use("/api/appointments", appointmentRoutes);

app.use((req, res) => {
  res.status(404).json({
    error: "Nie znaleziono endpointu",
  });
});

app.use((error, req, res, next) => {
  log("error", "request_failed", {
    method: req.method,
    path: req.path,
    errorCode: String(error.code || error.name || "UNKNOWN"),
  });

  if (res.headersSent) {
    return next(error);
  }

  const status =
    Number.isInteger(error.status) &&
    error.status >= 400 &&
    error.status < 500
      ? error.status
      : 500;

  res.status(status).json({
    error:
      status === 500
        ? "Wewnętrzny błąd serwera"
        : "Nieprawidłowe żądanie",
  });
});

app.listen(PORT, "0.0.0.0", () => {
  log("info", "server_started", {
    port: PORT,
  });
});