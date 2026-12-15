# 611marco-web — portfolio

Portfolio of Mark Azhusin (611marco) — developer & designer
(web, product, brand, sound).

Live at **[611.su](https://611.su)**.

React 19 + Vite + Tailwind CSS 4, built as a single self-contained
`index.html` (`vite-plugin-singlefile`).

## Local development

```bash
npm ci
npm run dev
```

## Production build

```bash
npm ci
npm run build   # -> dist/index.html
```

## Deploy (Docker container)

The site ships as a static nginx container. It binds to
`127.0.0.1:6115` on the host; the host reverse proxy (Caddy) fronts it
on the public domain.

```bash
git clone https://github.com/markazhusin/611marco-web.git
cd 611marco-web
docker compose up -d --build
docker compose ps   # -> 611marco-web, healthy
```

Caddy vhost for the domain:

```caddyfile
611.su {
	reverse_proxy 127.0.0.1:6115
}

www.611.su {
	redir https://611.su{uri}
}
```

Update an existing deploy:

```bash
git pull
docker compose up -d --build
```
