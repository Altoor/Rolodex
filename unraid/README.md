# Rolodex as a single Unraid container

This image (`ghcr.io/altoor/rolodex`) bundles **Postgres + pgvector, the API, and
the web UI** in one container so Rolodex installs like a normal Unraid app:
one template, one WebUI button, one appdata folder.

Ollama and Whisper are **not** bundled. Point the template at servers you already
run (the Unraid Ollama container, or another machine).

## Requirements

- Unraid 6.12 or newer, x86_64
- About 2 GB of free disk for the image and 512 MB+ for appdata
- At least 2 GB RAM for the container (more if Ollama shares the host)
- An Ollama server reachable from the container

## Install

1. On the Unraid server, drop the template into the user templates folder:

   ```sh
   wget -O /boot/config/plugins/dockerMan/templates-user/rolodex.xml \
     https://raw.githubusercontent.com/Altoor/Rolodex/main/unraid/rolodex.xml
   ```

2. In the Unraid web UI go to **Docker → Add Container** and pick the
   **Rolodex** template from the Template dropdown.

3. Set:
   - **App data** — defaults to `/mnt/user/appdata/rolodex` (Postgres + secret)
   - **Files** — defaults to `/mnt/user/files/rolodex` (workspace)
   - **Ollama URL** — defaults to `http://172.17.0.1:11434`, which reaches an
     Ollama container that publishes port 11434 on the Unraid host. If Unraid
     uses a custom Docker network, use `http://<unraid-ip>:11434`.
   - **Auth secret** — leave blank; one is generated on first start and stored
     in appdata.

   > Postgres lives in the app data path. For the most reliable database I/O,
   > point it at a cache-only location such as `/mnt/cache/appdata/rolodex`
   > (or a cache-only share) instead of the FUSE `/mnt/user` union. Include it
   > in your appdata backup either way.

4. Apply. The first start initializes Postgres, runs migrations, and launches
   the app. Wait for the health check (1–2 minutes on a slow disk).

5. Click **WebUI** (or open `http://<unraid-ip>:3001`). The first account you
   create becomes the administrator.

## Ports

| Port | Purpose |
| --- | --- |
| 3001 | Web UI and API proxy |
| 4000 | Optional direct API access |

The web server proxies `/graphql`, `/files`, `/health`, and `/api` to the
backend on the same origin. For LAN access you can use only port 3001 if you
set `API_PUBLIC_ORIGIN` to the web URL, for example
`http://<unraid-ip>:3001`. Otherwise the web app calls the API on port 4000 and
both ports must be reachable. Tailscale needs only port 3001.

## Tailscale

Keep the container bound as it is and expose just the web port:

```sh
tailscale serve --bg --https=443 http://127.0.0.1:3001
```

Open `https://<host>.<tailnet>.ts.net/`. Because the API is proxied on the same
origin, you do **not** need a second Serve port, `API_PUBLIC_ORIGIN`, or CORS
settings. Leave **API public origin** empty.

If actions return 404, the request is reaching Next.js instead of the backend:
check that `tailscale serve status` points 443 at port **3001** and that
`API_PUBLIC_ORIGIN` is empty (or points at a port you actually serve).

## Ollama and Whisper

Rolodex needs an Ollama server for generation and embeddings. The template
defaults to the Docker bridge gateway so an Ollama container publishing 11434 on
the host works without extra networking.

Pull the models you plan to use, including the embedding model:

```sh
ollama pull nomic-embed-text
# plus a chat model, for example:
ollama pull gemma4:e4b
```

Whisper is optional. To use it, run a Speaches/faster-whisper container and set:

```text
WHISPER_BACKEND=faster_whisper
WHISPER_API_URL=http://<unraid-ip>:9000/v1/audio/transcriptions
WHISPER_MODEL=Systran/faster-whisper-large-v3
```

## Updating

In the Docker tab, click **Check for Updates** then **Update** (or
`docker compose pull && docker compose up -d` if you run it that way). Migrations
run automatically at startup. Back up the appdata folder first.

Back up:

```sh
# appdata (Postgres data + secret)
cp -a /mnt/user/appdata/rolodex /mnt/user/backups/rolodex-appdata-$(date +%F)
# workspace
cp -a /mnt/user/files/rolodex /mnt/user/backups/rolodex-files-$(date +%F)
```

## Troubleshooting

- **"Load failed" / "Failed to fetch" when clicking anything** — the browser
  cannot reach the API on port 4000. Confirm `curl http://<unraid-ip>:4000/health`
  from the browser machine. If you use the Docker template, both ports are
  published; if you use compose, do not leave `API_PUBLIC_ORIGIN` pointing at a
  host you have not set up.
- **Container restarts / unhealthy** — check `docker logs rolodex` for
  `[rolodex]` lines. Postgres data lives in the appdata path; a permissions
  problem there usually shows up during `initdb`.
- **Models fail** — verify the Ollama URL from inside the container:

  ```sh
  docker exec rolodex node -e "fetch(process.env.OLLAMA_BASE_URL + '/api/tags').then(r=>r.text()).then(console.log)"
  ```

## Building locally

```sh
docker build --target all-in-one -t rolodex:local .
docker run --rm -p 3001:3001 -p 4000:4000 \
  -v /tmp/rolodex-config:/config \
  -v /tmp/rolodex-files:/files \
  -e OLLAMA_BASE_URL=http://172.17.0.1:11434 \
  rolodex:local
```
