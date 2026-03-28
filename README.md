# SecureComm

SecureComm is our COMP3334 course project: a secure 1-to-1 messaging system with password + OTP authentication, contact management, end-to-end encrypted messaging, delivery status, offline relay, timed message expiry, and key verification workflows.

This repository is organized as a small full-stack workspace:

- `securecomm-web/` - Next.js frontend
- `securecomm-api/` - Express + MySQL backend
- `scripts/` - local development helpers

## Current Scope

The current implementation includes:

- Password + TOTP login flow
- Contact search, friend requests, accept/decline/cancel
- Contacts, blocking, removing, and verification state
- 1-to-1 conversations
- Client-side message encryption/decryption
- Identity key registration and fingerprint display
- Key change warnings
- Message delivery states: queued / sent / delivered
- Offline relay after reconnect
- Timed message expiry and cleanup
- Replay / duplicate message protection
- HTTPS / WSS local development mode with a self-signed certificate

## Tech Stack

- Frontend: Next.js 16, React 19, TypeScript
- Backend: Express 5, Node.js
- Database: MySQL
- Realtime: WebSocket (`ws`)
- Auth: JWT + TOTP (`otplib`)
- Crypto / E2EE: Web Crypto API on the client
- Package manager: `pnpm`

## Repository Layout

```text
COMP3334_Group/
  securecomm-web/          Next.js frontend
  securecomm-api/          Express backend
  scripts/                 helper scripts
  README.md                repository guide
```

Backend internals follow a layered MVC-style structure:

```text
securecomm-api/src/
  config/
  controllers/
  middlewares/
  models/
  realtime/
  routes/
  services/
  utils/
  app.js
  server.js
```

## Prerequisites

Install these first:

- Node.js 20+ recommended
- `pnpm`
- MySQL 8.x

## First-Time Setup

### 1. Install dependencies

From the repository root:

```bash
pnpm run install:all
```

### 2. Configure the backend

Copy:

- `securecomm-api/.env.example` -> `securecomm-api/.env`

Then fill in your local MySQL credentials.

Important backend environment variables:

```env
PORT=4000
CLIENT_ORIGIN=http://localhost:3000
JWT_SECRET=replace-with-a-long-random-secret
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=securecomm
DB_USER=root
DB_PASSWORD=
```

### 3. Create the database schema

Run the SQL files in this order:

1. `securecomm-api/database/01_auth_schema.sql`
2. `securecomm-api/database/02_contacts_schema.sql`
3. `securecomm-api/database/03_messaging_schema.sql`
4. `securecomm-api/database/04_security_status_schema.sql`
5. `securecomm-api/database/05_message_replay_schema.sql`
6. `securecomm-api/database/06_message_state_schema.sql`

You can run them using MySQL Workbench or your preferred MySQL client.

### 4. Optional frontend local env file

For TLS mode, you can also copy:

- `securecomm-web/.env.local.example` -> `securecomm-web/.env.local`

This is optional because the root TLS script already injects these values.

## Running the Project

### Standard local development

Starts frontend over HTTP and backend over HTTP:

```bash
pnpm run dev
```

Services:

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:4000`
- WebSocket: `ws://localhost:4000/ws`

### TLS local development

Starts frontend over HTTPS and backend over HTTPS/WSS:

```bash
pnpm run dev:tls
```

This command will:

1. Generate a self-signed local certificate
2. Start the frontend at `https://localhost:3000`
3. Start the backend at `https://localhost:4000`
4. Use `wss://localhost:4000/ws` for realtime events

If the browser shows a certificate warning the first time, continue manually. This is expected for a self-signed development certificate.

### Run frontend only

```bash
pnpm run dev:web
```

### Run backend only

```bash
pnpm run dev:api
```

## Local TLS Notes

The repository includes a development helper:

- `scripts/generate-dev-cert.mjs`

Generated certificates are written to:

- `securecomm-api/certs/localhost-key.pem`
- `securecomm-api/certs/localhost-cert.pem`

These files are ignored by Git and should not be committed.

For a more production-like setup, replace the self-signed certificate with a trusted certificate and set:

```env
TLS_ENABLED=true
TLS_KEY_PATH=...
TLS_CERT_PATH=...
TLS_CA_PATH=...
```

## Authentication Notes

SecureComm uses password + TOTP authentication.

Registration returns an OTP setup secret. The expected flow is:

1. Register an account
2. Save the OTP setup secret
3. Add the secret to an authenticator app
4. Log in with password
5. Complete the second step using the current 6-digit TOTP code

Supported authenticator apps include:

- Google Authenticator
- Microsoft Authenticator
- Authy
- 1Password OTP

### How to Get the 6-Digit OTP Code

After registration, the frontend shows an **OTP setup secret** once.

Example:

```text
OTP setup secret: ABCD1234EFGH5678
```

You can use this secret in one of two ways.

#### Option 1: Use an authenticator app

1. Open Google Authenticator, Microsoft Authenticator, Authy, or another TOTP app
2. Add a new account manually
3. Paste the OTP setup secret
4. The app will start generating a 6-digit code that refreshes every 30 seconds
5. Enter that code on the OTP page after password login

#### Option 2: Generate the code from the terminal

From the repository root:

```bash
node -e "const { authenticator } = require('./securecomm-api/node_modules/otplib'); console.log(authenticator.generate('YOUR_OTP_SETUP_SECRET'));"
```

Replace `YOUR_OTP_SETUP_SECRET` with the secret shown after registration.

This prints the current valid 6-digit OTP code for local testing.

## Quick Test Guide

### End-to-end local test flow

1. Start MySQL
2. Apply the SQL schema files if this is a fresh setup
3. Start the project:

```bash
pnpm run dev:tls
```

4. Open:
   - one normal browser window
   - one private/incognito window
5. In the first window, register **User A**
6. Save the OTP setup secret shown after registration
7. Generate the current 6-digit code using an authenticator app or the terminal command above
8. Log in as **User A**
9. In the second window, repeat the same process for **User B**
10. In User A:
    - go to **Contacts**
    - open **Add Contact**
    - search for User B
    - send a friend request
11. In User B:
    - open **Friend Requests**
    - accept the request
12. In either window:
    - open **Chat**
    - select the contact
    - send an encrypted message
13. Verify that:
    - the recipient receives the message
    - delivery status updates
    - unread counters change
    - loading older messages works

### Quick backend health check

After startup, verify the backend is reachable:

```bash
curl -k https://localhost:4000/api/health
```

Expected response:

```json
{"ok":true,"message":"SecureComm API is running."}
```

### Quick frontend reachability check

```bash
curl -k -I https://localhost:3000
```

You should see an HTTP `200 OK` response header.

## Feature Walkthrough

### Contacts

- Search users
- Send friend request
- Accept / decline / cancel requests
- Block / unblock users
- Remove friends
- Mark contacts as verified

### Messaging

- 1-to-1 chat only
- Client-side encrypted message payloads
- Delivery states:
  - `queued`
  - `sent`
  - `delivered`
- Offline relay when the recipient reconnects
- Incremental loading for older message history
- Unread counts from backend state

### Security

- Identity key registration
- Fingerprint display
- Key rotation detection
- Key-changed warning state
- Duplicate message protection
- Message expiry cleanup
- Rate limiting on sensitive endpoints

## Quality Checks

### Frontend

```bash
pnpm --dir securecomm-web lint
pnpm --dir securecomm-web build
```

### Backend

```bash
pnpm --dir securecomm-api check
```

## Team Development Notes

- Use the repository root for workspace-level commands.
- Use `securecomm-web/` for frontend-specific work.
- Use `securecomm-api/` for backend-specific work.
- Do not commit:
  - `.env`
  - generated TLS certificates
  - local machine-specific files

## Known Development Caveats

- The local TLS certificate is self-signed, so browsers will warn until trusted manually.
- OTP setup secrets are shown during enrollment and should be stored carefully during testing.
- Existing test data in MySQL may affect repeated manual testing unless cleaned up.

## Suggested Teammate Workflow

1. Pull the latest code
2. Install dependencies
3. Make sure MySQL is running
4. Apply the SQL schema files
5. Configure `securecomm-api/.env`
6. Start with `pnpm run dev:tls`
7. Test with two browser windows:
   - one normal window
   - one private/incognito window

## Deliverables Still Outside This README

This README is for repository onboarding only. The course submission still needs:

- final report
- security test cases
- deployment / usage guide
- presentation video
