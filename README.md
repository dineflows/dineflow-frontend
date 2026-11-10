# DineFlow frontend

The DineFlow frontend is a Next.js application. Its header checks the backend
health endpoint and displays whether the API is online.

## Local development

Start the backend from `dineflow-backend`:

```bash
make up
make run
```

In another terminal, start the frontend from `dineflow-frontend`:

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The header should show
**Backend ok** while the API is running, and **Backend offline** after it stops.
The navigation menu is available from the hamburger button on mobile widths.

## Verification

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Docker

Build the standalone production image from this directory:

```bash
docker build --build-arg BACKEND_URL=http://backend:8080 -t dineflow-frontend .
```

`BACKEND_URL` is used when Next.js resolves the `/api/v1` rewrite at build time.
