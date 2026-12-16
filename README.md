# PingerFE

Angular frontend for the **Pinger** device-tracking platform. It provides JWT-based authentication, a real-time view of a user's connected devices (via SignalR), and admin-oriented user management.

## Features

- **Authentication** — login (multipart form) and registration against the Pinger API; the JWT is stored in `localStorage` and attached to every request via a functional HTTP interceptor. Expired/invalid tokens (401) automatically log the user out.
- **Device Hub (live)** — a real-time table of the signed-in user's sessions/devices, kept up to date over a SignalR WebSocket connection (`/device-hub`). Shows device name, IP address, online status, and last activity, with an action to terminate a session.
- **User Management** — admin-only page listing all users, with deactivate / reactivate / remove actions behind confirmation dialogs.
- **Route protection** — an auth guard protects the `/devices` and `/users` routes.

## Tech stack

- Angular 22 (standalone components, signals, SCSS)
- Angular Material
- `@microsoft/signalr` for the real-time device hub

## Prerequisites

- **Node.js 20+** (developed on Node 24) and npm
- The **Pinger backend API** running at `http://localhost:5181` (exposes `/api/*` and the `/device-hub` SignalR endpoint)

## Setup

```bash
# install dependencies
npm install

# start the dev server (http://localhost:4200)
npm start
```

The dev environment (`src/environments/environment.ts`) points at the backend:

| Setting  | Value                             |
| -------- | ----------------------------------- |
| API URL  | `http://localhost:5181/api`         |
| Hub URL  | `http://localhost:5181/device-hub`  |

If your backend runs elsewhere, update `src/environments/environment.ts` accordingly.

## Environments

- **Development** (`ng serve` / `ng build`): absolute URLs to `http://localhost:5181`.
- **Production** (`ng build --configuration production`): relative URLs (`/api`, `/device-hub`), so the built app can be served behind a reverse proxy in front of the API.

## Build

```bash
# production build → dist/pinger-fe
ng build
```

Serve the contents of `dist/pinger-fe` from any static web server, proxying `/api` and `/device-hub` to the backend.

## Project structure

```
src/app/
├── core/
│   ├── services/        # auth, signalr, device, user services
│   ├── interceptors/    # JWT auth interceptor (Bearer header, 401 auto-logout)
│   └── guards/          # auth route guard
├── features/
│   ├── auth/            # login, register
│   ├── device-hub/      # live device list (SignalR)
│   └── user-management/ # admin user dashboard + confirm dialog
└── shared/models/        # API DTOs
```
