# Clash

Clash is a real-time "this vs that" voting app. You create a clash, upload two images to compete against each other, and share a link. Anyone who opens the link can vote and comment without an account, and every open page sees the votes and comments update live.

The repo has two apps:

| Folder | What it is | Default port |
|---|---|---|
| [`server/`](server) | Express 5 + TypeScript API, socket.io, BullMQ queues, Prisma (PostgreSQL) | 7000 |
| [`front/`](front) | Next.js 16 (App Router) + React 19, NextAuth, Tailwind CSS 4, shadcn/ui | 3000 |

## Features

- **Accounts:** register, email verification link, login, logout, forgot/reset password
- **Clashes:** create, edit, and delete a clash (title, description, cover image, expiry date) from the dashboard
- **Items:** upload the two images that will compete
- **Sharing:** copy a public link to the clash
- **Live voting:** anyone with the link votes once (per browser) and sees animated live counts
- **Live comments:** anyone with the link can comment; comments appear instantly for everyone viewing
- **Owner results view:** the owner watches votes and comments arrive in real time
- **Expiry:** after the expiry date, the public page shows that voting is closed

## Architecture

```mermaid
flowchart LR
    Browser["Browser<br/>(Next.js pages)"]
    Next["Next.js server<br/>(NextAuth, server rendering)"]
    API["Express API<br/>+ socket.io"]
    Redis[("Redis<br/>BullMQ queues")]
    PG[("PostgreSQL")]
    SMTP["SMTP server"]

    Browser -- "pages, login" --> Next
    Next -- "REST (server-side fetch)" --> API
    Browser -- "REST (uploads, edits)" --> API
    Browser <-- "socket.io (votes, comments)" --> API
    API -- "Prisma" --> PG
    API -- "add jobs" --> Redis
    Redis -- "workers" --> API
    API -- "emails" --> SMTP
```

- The **API** owns all data. It stores uploaded images in `server/public/images/` and serves them at `/images/<file>`.
- **Redis/BullMQ** runs three queues, so slow work never blocks a request or a socket event:
  - `emailQueue` sends verification and password-reset emails.
  - `votingQueue` increments a vote count.
  - `commentQueue` saves a comment.
  
  Each job is retried up to 3 times with exponential backoff.
- The **frontend** uses NextAuth (credentials provider) to keep the API's JWT in the user's session, then sends it as the `Authorization` header on API calls.

## User flows

### Register and verify email

1. The user fills in `/register` (name ≥ 3 chars, valid email, password ≥ 6 chars, matching confirmation).
2. The API hashes the password with bcrypt, stores the user with a random `email_verify_token`, and queues a verification email.
3. The email links to `GET {APP_URL}/verify-email?email=…&token=…` on the API.
   - **Token matches:** the API sets `email_verified_at`, clears the token, and redirects to the frontend `/login`.
   - **Token doesn't match:** the API renders an "invalid link" page (`/verify-error`).

> Login currently does **not** require a verified email. See [Known limitations](#known-limitations).

### Login and logout

```mermaid
sequenceDiagram
    participant U as Browser
    participant N as Next.js
    participant A as API
    U->>N: submit /login form (server action)
    N->>A: POST /api/auth/check/credentials
    A-->>N: 200 OK, or 422 with field errors
    N-->>U: show errors, or call signIn("credentials")
    U->>N: NextAuth credentials callback
    N->>A: POST /api/auth/login
    A-->>N: user + "Bearer <JWT>" (valid 365 days)
    N-->>U: session cookie, redirect to /dashboard
```

- The form checks credentials first so it can show field-level errors. Only then does it start the NextAuth sign-in.
- The API's JWT is stored inside the NextAuth session (`session.user.token`).
- `front/src/proxy.ts` (Next 16's replacement for middleware) protects `/dashboard` and `/clash/items/*`. Signed-out visitors are redirected to `/login`.
- **Logout** (avatar menu → Logout → confirm) clears the NextAuth session and returns to `/login`.

### Forgot and reset password

1. On `/forget-password`, the user enters their email.
2. The API stores a random `password_reset_token` with a timestamp and queues an email. The email links to `{CLIENT_APP_URL}/reset-password?email=…&token=…`.
3. The reset page sends the new password with the token to `POST /api/auth/reset-password`.
   - The token must match and be **less than 2 hours old**.
   - On success, the password is replaced, the token is cleared, and the user is sent to `/login`.

### Create and manage a clash (owner)

1. On `/dashboard`, click **Create Clash** and fill in the form:
   - title: 2–60 chars
   - description: optional, up to 500 chars
   - cover image: required
   - expiry date: the date picker doesn't offer past dates
   
   The expiry is stored as the **end** of the chosen day (23:59:59 local time), so a clash set to expire today stays open all day.
2. Each card's **⋮** menu offers:
   - **Edit:** same form, prefilled. Leaving the image empty keeps the current one; uploading a new one deletes the old file.
   - **Copy Link:** copies the public URL `{NEXT_PUBLIC_APP_URL}/clash/<id>`.
   - **Delete:** after confirmation, removes the clash, its items and comments (database cascade), and their image files.
3. Only the owner can edit, delete, or add items. Any other user gets `401`.

### Add items, then watch results (owner)

1. Click **Items** on a card to open `/clash/items/<id>`. Only the owner can open this page; anyone else gets a 404.
2. If the clash has no items yet, the page shows two upload slots with a **VS** between them. Choose both images and submit; the API rejects fewer than two.
3. Once items exist, the same page becomes the live results view: both images, animated vote counts, and the comment list, all updated over socket.io.

### Vote and comment (public)

Anyone with the link opens `/clash/<id>`. No account is needed.

- **No items yet:** the page says so.
- **Expired:** the page says voting is closed.
- **Otherwise:** each image has a **Vote** button. After voting, the buttons are replaced by live animated counts. The vote is remembered in the browser's `localStorage`, so reloading doesn't allow another vote.
- **Comments:** anyone can post a comment (minimum 2 characters). It appears at the top of the list immediately.

```mermaid
sequenceDiagram
    participant V as Voter's browser
    participant S as API (socket.io)
    participant Q as Redis (BullMQ)
    participant DB as PostgreSQL
    participant O as Other open pages
    V->>V: update own count immediately
    V->>S: emit "clashing-<clashId>" {clashId, clashItemId}
    S->>Q: add job to votingQueue
    S-->>O: broadcast "clashing-<clashId>"
    O->>O: increment that item's count
    Q->>DB: worker: count = count + 1 (after 500 ms delay)
```

Comments follow the same path with the event `clashing_comment-<clashId>` (payload `{id, comment, created_at}`) and the `commentQueue`, which inserts a `ClashComments` row.

## API reference

All endpoints return JSON. Validation errors return **422** with `errors: { field: "message" }`. Endpoints marked 🔒 need `Authorization: Bearer <token>`.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | | Create account, send verification email |
| POST | `/api/auth/check/credentials` | | Validate email/password without issuing a token |
| POST | `/api/auth/login` | | Return user data and a JWT |
| GET | `/api/auth/user` | 🔒 | Current user from the token |
| POST | `/api/auth/forget-password` | | Send reset-password email |
| POST | `/api/auth/reset-password` | | Set a new password with the emailed token |
| GET | `/verify-email?email=&token=` | | Verification link target; redirects to frontend login |
| GET | `/verify-error` | | "Invalid verification link" page |
| GET | `/api/clash` | 🔒 | List your clashes (newest first) |
| POST | `/api/clash` | 🔒 | Create a clash (multipart: `title`, `description`, `expire_at`, `image`) |
| GET | `/api/clash/:id` | | Public: a clash with its items and comments |
| PUT | `/api/clash/:id` | 🔒 owner | Update a clash (optional new `image`) |
| DELETE | `/api/clash/:id` | 🔒 owner | Delete a clash, its items, comments and images |
| POST | `/api/clash/items` | 🔒 owner | Add items (multipart: `id`, at least two `images[]`) |
| GET | `/images/<file>` | | Uploaded images |

**Images:** at most 2 MB each; types png, jpg/jpeg, gif and webp.

**Rate limits:**
- All `/api/*` routes: 100 requests per hour per IP.
- Register, login, check-credentials and forgot-password: 30 per hour per IP.

### Socket.io events

| Event (client → server → other clients) | Payload | Effect |
|---|---|---|
| `clashing-<clashId>` | `{ clashId, clashItemId }` | +1 vote for that item |
| `clashing_comment-<clashId>` | `{ id: clashId, comment, created_at }` | New comment on that clash |

## Data model

```mermaid
erDiagram
    User ||--o{ Clash : creates
    Clash ||--o{ ClashItem : has
    Clash ||--o{ ClashComments : has
    User {
        int id PK
        string name
        string email UK
        string password "bcrypt hash"
        string email_verify_token
        datetime email_verified_at
        string password_reset_token
        datetime token_send_at
    }
    Clash {
        int id PK
        int user_id FK
        string title
        string description "optional"
        string image
        datetime expire_at
    }
    ClashItem {
        int id PK
        int clash_id FK
        string image
        int count "votes"
    }
    ClashComments {
        int id PK
        int clash_id FK
        string comment
    }
```

All foreign keys use `ON DELETE CASCADE`: deleting a user removes their clashes, and deleting a clash removes its items and comments.

## Running locally

### Prerequisites

- Node.js 20+
- PostgreSQL
- Redis 6.2+ (on Windows: Memurai, WSL, or Docker)
- An SMTP account, for verification and reset emails. Everything else works without one.

### 1. Backend

```bash
cd server
npm install
cp .env.example .env        # then fill in the values below
npx prisma generate
npx prisma migrate deploy   # or `npx prisma migrate dev` while developing
npm run dev                 # compiles TypeScript, then runs with nodemon on :7000
```

| Variable | Example | Purpose |
|---|---|---|
| `PORT` | `7000` | API port |
| `APP_URL` | `http://localhost:7000` | Public API URL, used in verification email links |
| `CLIENT_APP_URL` | `http://localhost:3000` | Frontend URL, used for CORS, redirects and reset links |
| `DATABASE_URL` | `postgresql://postgres:postgres@localhost:5432/clash?schema=public` | PostgreSQL connection |
| `JWT_SECRET` | a long random string | Signs login tokens |
| `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD`, `FROM_EMAIL` | | Outgoing email (port 587) |
| `REDIS_HOST` | `localhost` | Redis for BullMQ (port 6379) |

### 2. Frontend

```bash
cd front
npm install
cp .env.example .env.local  # then fill in the values below
npm run dev                 # http://localhost:3000
```

| Variable | Example | Purpose |
|---|---|---|
| `NEXTAUTH_URL` | `http://localhost:3000` | Frontend URL, for NextAuth |
| `NEXTAUTH_SECRET` | a long random string | Encrypts the session cookie |
| `NEXT_PUBLIC_BACKEND_URL` | `http://localhost:7000` | API and socket.io URL, used in the browser and on the server |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` | Used to build the shareable clash link |

To generate a secret: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

### Production builds

```bash
cd server && npm run build && npm start   # tsc + copies EJS views into dist/
cd front  && npm run build && npm start
```

## Project structure

```
server/
  prisma/                 schema.prisma and migrations
  public/images/          uploaded images (git-ignored)
  src/
    index.ts              Express + HTTP server + socket.io setup
    socket.ts             socket.io event handling (votes, comments)
    routes/               auth, password, verify-email and clash routes
    jobs/                 BullMQ queues + workers (email, voting, comments)
    middleware/           JWT auth middleware
    validations/          zod schemas
    config/               database, mail, queue, rate-limit, file types
    views/                EJS email templates and the verify-error page
front/
  src/
    app/                  routes: /, (auth)/*, dashboard, clash/[id], clash/items/[id]
    actions/              server actions for the auth forms
    components/clash/     clash form dialog, cards, menu, items upload, voting, results
    hooks/useClashSocket  live votes and comments over socket.io
    fetch/                server-side API fetchers
    lib/                  env, API endpoint URLs, socket client, helpers
    proxy.ts              protects /dashboard and /clash/items/*
```

## Known limitations

- **Unverified emails can log in.** The verify-email flow records `email_verified_at`, but login doesn't check it yet.
- **One vote per browser, not per person.** The vote guard is `localStorage` only, so a private window or another browser can vote again. Socket events aren't authenticated or rate-limited.
- **The API doesn't check expiry dates.** Only the frontend date picker prevents past dates.
- **Comments are anonymous.** They aren't linked to a user.
- **Images are stored on local disk.** In a multi-server deployment they'd need shared storage (for example S3).
