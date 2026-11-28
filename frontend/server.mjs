import http from "node:http";
import { readFile } from "node:fs/promises";
import {
  dirname,
  resolve,
  sep,
  extname,
} from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));

const upstream = (
  process.env.API_ORIGIN ||
  "https://vetbook-api-61698-hjgsh5dwb5fcgpdn.norwayeast-01.azurewebsites.net"
).replace(/\/+$/, "");

const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ico": "image/x-icon",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};

const server = http.createServer(async (req, res) => {
  const send = (status, value) => {
    res.writeHead(status, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    });

    res.end(
      req.method === "HEAD"
        ? undefined
        : JSON.stringify(value)
    );
  };

  try {
    const url = new URL(req.url, "http://localhost");
    const isHealth = url.pathname === "/health";
    const isApi = url.pathname.startsWith("/api/");

    if (isHealth || isApi) {
      if (
        isHealth &&
        !["GET", "HEAD"].includes(req.method)
      ) {
        send(405, {
          error: "Method not allowed",
        });
        return;
      }

      let size = 0;
      const chunks = [];

      for await (const chunk of req) {
        size += chunk.length;

        if (size > 1024 * 1024) {
          send(413, {
            error: "Request too large",
          });
          return;
        }

        chunks.push(chunk);
      }

      const headers = {
        Accept: "application/json",
      };

      if (req.headers["content-type"]) {
        headers["Content-Type"] =
          req.headers["content-type"];
      }

      const targetPath = isHealth
        ? "/health"
        : url.pathname + url.search;

      const response = await fetch(
        upstream + targetPath,
        {
          method: req.method,
          headers,
          body: ["GET", "HEAD"].includes(req.method)
            ? undefined
            : Buffer.concat(chunks),
          redirect: "manual",
          signal: AbortSignal.timeout(15000),
        }
      );

      const data = Buffer.from(
        await response.arrayBuffer()
      );

      res.writeHead(response.status, {
        "Content-Type":
          response.headers.get("content-type") ||
          "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      });

      res.end(
        req.method === "HEAD" ? undefined : data
      );

      return;
    }

    if (!["GET", "HEAD"].includes(req.method)) {
      send(405, {
        error: "Method not allowed",
      });
      return;
    }

    const pathname = decodeURIComponent(url.pathname);

    const file = resolve(
      root,
      "." + (
        pathname === "/"
          ? "/index.html"
          : pathname
      )
    );

    if (
      !file.startsWith(root + sep) ||
      !types[extname(file)]
    ) {
      send(404, {
        error: "Not found",
      });
      return;
    }

    let data;

    try {
      data = await readFile(file);
    } catch {
      send(404, {
        error: "Not found",
      });
      return;
    }

    res.writeHead(200, {
      "Content-Type": types[extname(file)],
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-cache",
    });

    res.end(
      req.method === "HEAD" ? undefined : data
    );
  } catch (error) {
    console.error(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: "error",
        service: "VetBook Web",
        event: "proxy_or_static_error",
        errorCode: error.name || "UNKNOWN",
      })
    );

    if (!res.headersSent) {
      send(502, {
        error: "Nie udało się obsłużyć żądania",
      });
    } else {
      res.end();
    }
  }
});

server.listen(
  Number(process.env.PORT || 8080),
  "0.0.0.0"
);