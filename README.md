# DineFlow frontend

The DineFlow frontend is a Next.js application. It calls the Go API through
Next.js route handlers: session tokens stay in `httpOnly` cookies, while
authenticated API requests are proxied server-side.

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

Copy `.env.example` to `.env.local` and set `BACKEND_URL` if the API is not at
`http://localhost:8080`. Open [http://localhost:3000](http://localhost:3000);
the app redirects to sign in when there is no active session. The header shows
the backend health state and the signed-in user. The navigation menu is
available from the hamburger button on mobile widths.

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
docker build -t dineflow-frontend .
```

Set `BACKEND_URL` at runtime (for example, `http://backend:8080` in a Compose
deployment). `REFRESH_TOKEN_TTL_SECONDS` should match the backend's
`REFRESH_TOKEN_TTL`.
