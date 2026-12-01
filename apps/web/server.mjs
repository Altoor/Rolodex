/**
 * Production web server for Rolodex.
 *
 * Next.js serves the application; API paths (`/graphql`, `/health`, `/files`,
 * `/api/...`) are proxied to the backend on the same origin. That keeps the
 * browser talking to one origin and one port, so a single Tailscale Serve (or
 * any reverse proxy) exposes the whole app — no separate backend port and no
 * CORS/origin configuration.
 *
 * Set `INTERNAL_API_ORIGIN` to the backend's address inside the network:
 *   compose:     http://backend:4000
 *   all-in-one:  http://127.0.0.1:4000
 */
import process from "node:process";
import { createServer, request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import next from "next";
import { shouldProxyPath } from "./proxy-routes.mjs";

const port = Number(process.env.PORT || 3001);
// Do not use process.env.HOSTNAME: container runtimes set it to the container
// id, which is not an interface we want to bind to.
const hostname = process.env.BIND_HOST || "0.0.0.0";
const apiOrigin = new URL(
  process.env.INTERNAL_API_ORIGIN || "http://127.0.0.1:4000",
);
const useHttps = apiOrigin.protocol === "https:";
const apiRequest = useHttps ? httpsRequest : httpRequest;
const apiPort = apiOrigin.port || (useHttps ? 443 : 80);

const app = next({ dev: false, hostname, port });
await app.prepare();
const handle = app.getRequestHandler();

function proxyHeaders(req) {
  const headers = { ...req.headers };
  headers["x-forwarded-host"] = req.headers.host ?? "";
  headers["x-forwarded-proto"] =
    req.headers["x-forwarded-proto"] ?? (req.socket.encrypted ? "https" : "http");
  if (req.socket.remoteAddress) {
    headers["x-forwarded-for"] = req.socket.remoteAddress;
  }
  // Hop-by-hop headers are per connection; Node manages the upstream one.
  delete headers.connection;
  delete headers["proxy-connection"];
  delete headers["keep-alive"];
  return headers;
}

function upstreamOptions(req) {
  return {
    protocol: apiOrigin.protocol,
    hostname: apiOrigin.hostname,
    port: apiPort,
    method: req.method,
    path: req.url,
    headers: proxyHeaders(req),
  };
}

function proxyHttp(req, res) {
  const upstream = apiRequest(upstreamOptions(req), (upRes) => {
    res.writeHead(upRes.statusCode ?? 502, upRes.headers);
    res.flushHeaders();
    upRes.pipe(res);
    upRes.on("error", () => res.destroy());
  });

  upstream.on("error", (err) => {
    console.error(
      "[web] backend proxy error:",
      err instanceof Error ? err.message : err,
    );
    if (!res.headersSent) {
      res.writeHead(502, { "content-type": "application/json" });
    }
    res.end(JSON.stringify({ error: "Backend unavailable" }));
  });

  req.pipe(upstream);
}

function proxyUpgrade(req, socket, head) {
  const upstream = apiRequest(upstreamOptions(req));

  upstream.on("upgrade", (upRes, upSocket, upHead) => {
    const lines = [
      `HTTP/1.1 ${upRes.statusCode} ${upRes.statusMessage ?? "Switching Protocols"}`,
    ];
    for (let i = 0; i < upRes.rawHeaders.length; i += 2) {
      lines.push(`${upRes.rawHeaders[i]}: ${upRes.rawHeaders[i + 1]}`);
    }
    socket.write(`${lines.join("\r\n")}\r\n\r\n`);
    if (upHead?.length) socket.write(upHead);
    if (head?.length) upSocket.write(head);

    const close = () => {
      socket.destroy();
      upSocket.destroy();
    };
    socket.on("error", close);
    socket.on("close", close);
    upSocket.on("error", close);
    upSocket.on("close", close);
    upSocket.pipe(socket).pipe(upSocket);
  });

  upstream.on("error", () => socket.destroy());
  upstream.end();
}

const server = createServer((req, res) => {
  const { pathname } = new URL(req.url ?? "/", "http://localhost");
  if (shouldProxyPath(pathname)) {
    proxyHttp(req, res);
    return;
  }
  void handle(req, res);
});

// HMR (development) and any future Next upgrades keep working.
const nextUpgrade =
  typeof app.getUpgradeHandler === "function" ? app.getUpgradeHandler() : null;

server.on("upgrade", (req, socket, head) => {
  const { pathname } = new URL(req.url ?? "/", "http://localhost");
  if (shouldProxyPath(pathname)) {
    proxyUpgrade(req, socket, head);
    return;
  }
  if (nextUpgrade) {
    nextUpgrade(req, socket, head);
    return;
  }
  socket.destroy();
});

server.listen(port, hostname, () => {
  console.log(
    `[web] listening on http://${hostname}:${port} (api ${apiOrigin.origin})`,
  );
});
