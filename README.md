# PixelVerse

PixelVerse is a full-stack photo-sharing platform and low-cost stock photography marketplace. Photographers compress images in the browser before upload, showcase their work on a discovery feed, build a following through reactions, bookmarks, threaded comments and peer ratings, and sell full-resolution downloads through a test-mode checkout flow.

**Monorepo layout:** Spring Boot API in [`/backend`](backend) + React (Vite) app in [`/frontend`](frontend).

---

## Architecture

```
┌──────────────────────────┐        unsigned upload        ┌──────────────────┐
│  React + Vite (Vercel)   │ ────────────────────────────▶ │    Cloudinary    │
│  • Tailwind UI           │ ◀──────────────────────────── │  original image  │
│  • browser-image-        │        secure_url             │  + transforms    │
│    compression           │                               └──────────────────┘
│  • JWT in localStorage   │                                        ▲
└────────────┬─────────────┘                                        │ thumbnail /
             │ REST + Bearer JWT                                   │ watermark /
             ▼                                                     │ attachment
┌──────────────────────────┐        Spring Data JPA        ┌────────┴─────────┐
│ Spring Boot 3 (Render)   │ ────────────────────────────▶ │ PostgreSQL       │
│  • Security + JJWT       │                               │ (Neon/Supabase)  │
│  • REST controllers      │                               └──────────────────┘
│  • PaymentService iface  │
└──────────────────────────┘
```

- **Image bytes never touch the backend.** The browser compresses the file, uploads it directly to Cloudinary with an unsigned preset, then posts only metadata (URL, sizes, category, price) to the API.
- **Paid previews are watermarked server-side by URL transformation.** The raw `imageUrl` is stored once; public responses for `PAID` photos return Cloudinary `l_text` overlay URLs instead of the full-resolution asset.
- **Payments sit behind an interface.** `PaymentService` currently has a zero-cost `TestModePaymentService`; a real Razorpay/Stripe implementation can be dropped in without touching controllers.

---

## Features

### Phase 1 — Core MVP
- Email/username + password auth with BCrypt hashes and stateless JWT tokens.
- Upload flow with **client-side auto image compression** (`browser-image-compression`):
  - "Auto-optimize for fast upload (Recommended)" toggle, ON by default.
  - Targets ~800 KB and resizes to max 1920px before upload.
  - Live badge, e.g. `Optimized: 5.4 MB → 520 KB (90% saved)`.
- Discovery feed: responsive masonry grid, category filter pills, debounced search, "Load more" pagination.
- Categories: Nature, Street, Minimal, Portraits, Architecture, Travel, Other.
- Photo detail page with title, description, tags, creator card, sizes, and compression savings.
- Creator profile pages (`/u/:username`).
- Free/Paid selection with price input on upload.
- Dark/light theme, loading spinners (including cold-start messaging), and clear error states.

### Phase 2 — Community & Watermarked Downloads
- Toggle like per user/photo with live count (`POST /api/photos/{id}/like`).
- Comment list and comment form on photo detail pages.
- Public feed/detail responses for `PAID` photos expose a watermarked Cloudinary transformation URL (text overlay + reduced width) instead of the raw asset.
- Full-resolution download endpoint that allows `FREE` photos, the owner, or a user with a completed order; otherwise returns `403`.
- Feed cards show like count, creator username, and a `FREE` or `₹price` tag.

### Phase 3 — Marketplace, Checkout & Creator Dashboard
- `Order` lifecycle: `PENDING → COMPLETED` (or `FAILED`) with `paymentRef`.
- Test-mode purchase modal labeled **"Test Mode — No Real Money Charged"**.
- Paid photos unlock full-resolution downloads immediately after confirmation.
- **My Purchases** page with one-click downloads for everything bought.
- **Creator Dashboard** (`/dashboard`):
  - KPI cards: Total Uploads, Storage Saved, Total Likes, Total Sales, Earnings (₹).
  - Recent sales table (photo, buyer, amount, status, date).
  - Uploaded photos table with inline price editing, "Make free", and delete.
- Deleting a photo is blocked if it has order history (to preserve purchase records).

### Phase 4 — Community, Feedback & Rating System
- **Reactions:** one reaction per user/photo from `LIKE`, `FIRE`, `CLAP`, or `LOVE`; clicking the same reaction removes it, choosing another switches it. Photo responses include `reactionCounts`, total `appreciationCount`, and the viewer's `userReaction`.
- **Bookmarks:** authenticated bookmark toggle on every photo plus a newest-first bookmark list endpoint (`GET /api/users/me/bookmarks`).
- **Threaded comments:** top-level comments and one level of replies (`parentCommentId`). Users can like and report comments; the photo owner can pin/unpin top-level comments. Pinned comments sort first, replies stay chronological, and `@username` mentions link to profiles.
- **Follow creators:** Follow/Following toggle on creator profiles with live `followersCount`, `followingCount`, and viewer `isFollowing` state.
- **Structured ratings:** separate five-criteria 1–5 star reviews (Creativity, Composition, Lighting, Visual Quality, Overall) with an optional feedback note. One review per user/photo (resubmitting updates it), owners cannot rate their own photos, and photo responses expose average breakdown and `myRating`.
- **Most Appreciated feed:** discovery feed can be sorted by `latest` or `most_appreciated` using total reactions.
- **Photo detail community UI:** interaction bar (reaction picker, bookmark, share link, comment jump), separate rating card and modal, and threaded comment section.

---

## Tech stack

| Layer | Technology |
| --- | --- |
| Backend | Java 21, Spring Boot 3.3, Spring Security, Spring Data JPA, JJWT 0.12, Bean Validation |
| Database | PostgreSQL (Neon/Supabase in production, H2 in tests) |
| Frontend | React 18, Vite 7, React Router 7, Tailwind CSS 3, Axios, `browser-image-compression` |
| Media | Cloudinary unsigned uploads + URL transformations |
| Tests | JUnit 5, Spring Boot Test, MockMvc, H2 (PostgreSQL compatibility mode) |

---

## Project structure

```
pixelverse/
├─ backend/
│  ├─ pom.xml
│  ├─ mvnw / mvnw.cmd / .mvn/wrapper/
│  └─ src/
│     ├─ main/java/com/pixelverse/
│     │  ├─ PixelVerseApplication.java
│     │  ├─ config/          # SecurityConfig (CORS, JWT filter chain), DataSourceConfig
│     │  ├─ controller/      # Auth, Photo, User, Order, Dashboard
│     │  ├─ dto/             # Request/response records per domain
│     │  ├─ entity/          # User, Photo, Category, LicenseType, PhotoLike, Comment, Order, OrderStatus,
│     │  │                   # ReactionType, PhotoReaction, Bookmark, Follow, PhotoRating, CommentLike
│     │  ├─ exception/       # ApiException, GlobalExceptionHandler
│     │  ├─ payment/         # PaymentService, PaymentResult, TestModePaymentService
│     │  ├─ repository/      # Spring Data repositories
│     │  ├─ security/        # JwtService, JwtAuthenticationFilter, CustomUserDetailsService, CurrentUserService
│     │  └─ service/         # Auth, Photo, Interaction, Reaction, Bookmark, Comment, Follow, Rating,
│     │                      # User, Order, Dashboard, CloudinaryUrl
│     ├─ main/resources/application.properties
│     └─ test/               # Context test + Phase 1–4 MockMvc flows (H2)
└─ frontend/
   ├─ package.json, vite.config.js, tailwind.config.js, postcss.config.js
   ├─ vercel.json, .env.example, index.html
   └─ src/
      ├─ main.jsx, App.jsx, index.css
      ├─ api/                # axios client, photos.js, orders.js
      ├─ components/         # Navbar, PhotoCard, MasonryGrid, CategoryPills, SearchBar,
      │                      # Spinner, Alert, EmptyState, ProtectedRoute, PurchaseModal,
      │                      # PhotoInteractionBar, RatingCard, RatingModal, CommentSection
      ├─ context/            # AuthContext, ThemeContext
      ├─ pages/              # Home, Upload, PhotoDetail, Profile, Login, Register,
      │                      # Purchases, Dashboard, NotFound
      └─ utils/              # format.js, cloudinary.js, download.js
```

---

## Environment variables

### Backend (`backend/src/main/resources/application.properties`)

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `DATABASE_URL` | Production | local JDBC fallback | Neon/Supabase URL `postgresql://user:pass@host/db?sslmode=require` or a standard `jdbc:postgresql://...` URL. Parsed by `DataSourceConfig` (URL-decodes credentials). |
| `SPRING_DATASOURCE_URL` / `SPRING_DATASOURCE_USERNAME` / `SPRING_DATASOURCE_PASSWORD` | Local fallback only | `jdbc:postgresql://localhost:5432/pixelverse`, `postgres`, `postgres` | Local PostgreSQL connection when `DATABASE_URL` is not set. |
| `DATABASE_USER` / `DATABASE_PASSWORD` | No | — | Credentials when `DATABASE_URL` has no user-info section. |
| `JWT_SECRET` | Production | dev secret | HMAC signing key. **Must be at least 32 bytes.** |
| `JWT_EXPIRATION_MS` | No | `86400000` | Token lifetime (24h). |
| `ALLOWED_ORIGINS` | Production | `http://localhost:5173` | Comma-separated allowed CORS origins (e.g. `https://pixelverse.vercel.app`). |
| `CLOUDINARY_CLOUD_NAME` | Optional | — | Cloudinary cloud name (shared configuration; backend derives transforms from stored URLs). |
| `CLOUDINARY_UPLOAD_PRESET` | Optional | — | Unsigned upload preset (used by the frontend `.env`). |
| `PORT` | No | `8080` | Set automatically by Render. |
| `DDL_AUTO` | No | `update` | Hibernate schema mode for the MVP. |

### Frontend (`frontend/.env`, see `frontend/.env.example`)

| Variable | Required | Example | Purpose |
| --- | --- | --- | --- |
| `VITE_API_URL` | Yes | `http://localhost:8080` | Base URL of the Spring Boot API. On Vercel use the Render URL. |
| `VITE_CLOUDINARY_CLOUD_NAME` | Yes | `my-cloud` | Cloudinary cloud name (Dashboard → Settings). |
| `VITE_CLOUDINARY_UPLOAD_PRESET` | Yes | `pixelverse_unsigned` | Unsigned upload preset (Settings → Upload → Upload presets). |

---

## Local setup

**Prerequisites:** Java 21, Node.js 20+ and npm, PostgreSQL 14+, and a free Cloudinary account.

### 1. Database

Create a database (for example `pixelverse`) in local PostgreSQL, or use a free Neon/Supabase database and copy its connection string.

### 2. Backend

```bash
cd backend
# Option A: rely on local defaults (localhost:5432/pixelverse, postgres/postgres)
# Option B: point at any Postgres URL
export DATABASE_URL='postgresql://postgres:postgres@localhost:5432/pixelverse'
export JWT_SECRET='replace-with-a-long-random-secret-at-least-32-bytes'
export ALLOWED_ORIGINS='http://localhost:5173'

./mvnw spring-boot:run          # Windows: mvnw.cmd spring-boot:run
```

The API starts on `http://localhost:8080` and creates tables automatically (`ddl-auto=update`).

Run the backend test suite (uses in-memory H2, no Postgres required):

```bash
./mvnw clean test               # Windows: mvnw.cmd clean test
```

### 3. Frontend

```bash
cd frontend
cp .env.example .env            # fill in the three VITE_* values
npm install
npm run dev                     # http://localhost:5173
```

Production build check:

```bash
npm run build
```

### 4. Cloudinary unsigned upload preset

1. Create a Cloudinary account and open the dashboard; copy the **Cloud name**.
2. Go to **Settings → Upload → Upload presets → Add upload preset**.
3. Set **Signing Mode** to **Unsigned**, save, and copy the preset name.
4. Put the cloud name and preset in `frontend/.env` as `VITE_CLOUDINARY_CLOUD_NAME` and `VITE_CLOUDINARY_UPLOAD_PRESET`.
5. Restart `npm run dev` after changing `.env`.

---

## API reference

All authenticated endpoints expect `Authorization: Bearer <jwt>`. Errors return JSON `{ timestamp, status, error, message, path }`.

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | — | Create account; returns `{ token, user }`. |
| `POST` | `/api/auth/login` | — | Log in with `identifier` (email or username) + `password`; returns `{ token, user }`. |
| `GET` | `/api/auth/me` | Yes | Current user summary. |
| `POST` | `/api/photos` | Yes | Save photo metadata + Cloudinary URL (free or paid). |
| `GET` | `/api/photos` | Public | Paginated feed: `?category=&search=&sort=latest\|most_appreciated&page=0&size=12`. |
| `GET` | `/api/photos/{id}` | Public | Photo detail + creator info + viewer state (`reactionCounts`, `appreciationCount`, `userReaction`, `bookmarked`, `ratingSummary`, `myRating`, `canDownload`, `purchased`, `isOwner`). |
| `PATCH` | `/api/photos/{id}` | Owner | Update title/description/category/tags/price/license. |
| `DELETE` | `/api/photos/{id}` | Owner | Delete photo and community records (blocked with `409` if it has order history). |
| `POST` | `/api/photos/{id}/like` | Yes | Legacy like toggle; returns `{ likeCount, liked }`. |
| `POST` | `/api/photos/{id}/reaction` | Yes | Toggle/change reaction `{ type: LIKE\|FIRE\|CLAP\|LOVE }`; returns `{ counts, total, userReaction }`. |
| `POST` | `/api/photos/{id}/bookmark` | Yes | Toggle bookmark; returns `{ bookmarked }`. |
| `GET` | `/api/photos/{id}/comments` | Public | Threaded comments with replies; pinned top-level first. |
| `POST` | `/api/photos/{id}/comments` | Yes | Add comment or reply (`{ content, parentCommentId? }`; legacy `text` accepted). |
| `POST` | `/api/photos/{id}/comments/{commentId}/pin` | Photo owner | Toggle pin on a top-level comment. |
| `POST` | `/api/photos/{id}/comments/{commentId}/like` | Yes | Toggle comment like; returns `{ likesCount, liked }`. |
| `POST` | `/api/photos/{id}/comments/{commentId}/report` | Yes | Report comment; returns `{ reported }`. |
| `GET` | `/api/photos/{id}/ratings` | Public | Rating averages/count and viewer's `myRating`. |
| `POST` | `/api/photos/{id}/ratings` | Yes | Create/update rating `{ creativity, composition, lighting, visualQuality, overall, feedbackNote? }`; owner gets `403`. |
| `GET` | `/api/photos/{id}/download` | Yes | Returns `{ url }` for the full-resolution file with `fl_attachment`. `403` for locked paid photos. |
| `GET` | `/api/users/me/bookmarks` | Yes | Bookmarked photos, newest first. |
| `GET` | `/api/users/{username}` | Public | Creator profile, stats, follower counts, `isFollowing`, and uploaded photos. |
| `POST` | `/api/users/{username}/follow` | Yes | Toggle follow; returns `{ following, followersCount, followingCount }`. |
| `POST` | `/api/orders/checkout` | Yes | Create/reuse a `PENDING` test order for `{ photoId }`. |
| `POST` | `/api/orders/{id}/confirm` | Buyer | Complete the simulated payment (`COMPLETED`), unlocking download. |
| `GET` | `/api/orders/my-purchases` | Yes | Completed purchases with photo metadata and download URLs. |
| `GET` | `/api/dashboard/creator` | Yes | Creator KPIs, recent sales, and owned photos. |

### Download permission rules

`GET /api/photos/{id}/download` returns the full-resolution URL only when the photo is `FREE`, the requester is the owner, or the requester has a `COMPLETED` `Order` for that photo. Everything else returns `403 Forbidden`.

### Paid preview rules

For `PAID` photos, public responses replace `imageUrl` with a Cloudinary transformation such as:

```
.../upload/c_limit,w_1200,q_auto,f_auto/l_text:Arial_52:PixelVerse%20Preview,co_white,o_65,g_center/v123/file.jpg
.../upload/c_limit,w_600,q_auto,f_auto/l_text:Arial_36:PixelVerse,co_white,o_65,g_center/v123/file.jpg
```

Owners and purchasers receive the raw URL. The same logic runs on the feed, detail, profile, and dashboard responses.

### Payment abstraction

`com.pixelverse.payment.PaymentService`:

```java
PaymentResult initiate(Order order);
PaymentResult confirm(Order order);
```

`TestModePaymentService` returns a `TEST-*` reference and succeeds instantly so the full purchase flow works without merchant keys. To integrate Razorpay/Stripe, implement `PaymentService`, register it as a Spring bean, and drive `Order.status` from real create/capture/webhook results. Controllers and `OrderService` remain unchanged.

---

## Deployment (free tier)

Recommended stack: **Vercel** (frontend) + **Render** (backend) + **Neon or Supabase** (PostgreSQL) + **Cloudinary** (media).

### 1. Database — Neon or Supabase

1. Create a free PostgreSQL project.
2. Copy the connection string (`postgresql://user:password@host/dbname?sslmode=require`).
3. Make sure the database is reachable from Render (Neon/Supabase connection pooling URLs work).

### 2. Backend — Render

1. **New → Web Service** → connect this GitHub repository.
2. **Root Directory:** `backend`
3. **Runtime:** Java (choose **Java 21**; set `JAVA_VERSION=21` if needed).
4. **Build Command:** `./mvnw clean package -DskipTests` (or `mvn clean package -DskipTests`).
5. **Start Command:** `java -jar target/pixelverse-backend-0.0.1-SNAPSHOT.jar`
6. **Health Check Path:** `/api/photos`
7. Environment variables:
   - `DATABASE_URL` = Neon/Supabase connection string
   - `JWT_SECRET` = random string of 32+ bytes
   - `ALLOWED_ORIGINS` = your Vercel URL (e.g. `https://pixelverse.vercel.app`)
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_UPLOAD_PRESET` (optional metadata)
8. Deploy and copy the service URL (e.g. `https://pixelverse-api.onrender.com`). Free instances spin down when idle; the first request may take ~30–60s, which the UI surfaces in loading copy.

> If you add a Vercel preview or custom domain, add it to `ALLOWED_ORIGINS` as a comma-separated entry.

### 3. Media — Cloudinary

Create the unsigned upload preset as described in local setup. Cloudinary serves thumbnails, watermarked previews, and attachment downloads through URL transformations, so no extra backend configuration is required beyond storing the returned `secure_url`.

### 4. Frontend — Vercel

1. **Add New → Project** → import this repository.
2. **Root Directory:** `frontend`
3. **Framework Preset:** Vite
4. **Build Command:** `npm run build`
5. **Output Directory:** `dist`
6. Environment variables:
   - `VITE_API_URL` = Render service URL
   - `VITE_CLOUDINARY_CLOUD_NAME` = Cloudinary cloud name
   - `VITE_CLOUDINARY_UPLOAD_PRESET` = unsigned preset name
7. Deploy. `frontend/vercel.json` rewrites all routes to `index.html` so BrowserRouter deep links (e.g. `/photos/1`, `/dashboard`) work on refresh.
8. Go back to Render and set `ALLOWED_ORIGINS` to the final Vercel URL, then redeploy if you created the Vercel project after the API.

---

## Testing & verification

```bash
# Backend: context test + full Phase 1–4 MockMvc flows on H2
cd backend
./mvnw clean test

# Frontend: production build
cd frontend
npm run build
```

`MarketplaceFlowTest` exercises registration/login conflicts, paid photo creation, watermarked public responses, like toggling, comments, download authorization, checkout/confirmation, purchase unlock, dashboard KPIs, price editing, order-history delete protection, and free-photo downloads.

`CommunityFlowTest` exercises reactions and changes, bookmarks, threaded comments/replies, comment likes/reporting, owner pin permissions, follows and counts, five-criteria rating upsert/averages/owner restriction, most-appreciated feed sorting, and cleanup of community records on photo deletion.

---

## Notes & limitations

- **Test-mode payments:** no real money moves. Orders and `paymentRef` values are simulated. Replace `TestModePaymentService` to go live.
- **Client-reported sizes:** `originalSizeKB` and `compressedSizeKB` are sent by the browser after local compression and drive the storage-saved badges and dashboard metric.
- **Schema management:** `ddl-auto=update` is used for MVP convenience; switch to Flyway or Liquibase migrations before a production launch.
- **Refresh tokens:** the JWT is stored in `localStorage` and expires after `JWT_EXPIRATION_MS`; users simply log in again.
- **Deletion:** photos with existing orders cannot be deleted so buyer purchase history and download access stay intact.
- **Ratings are separate from likes/reactions:** community ratings use five 1–5 criteria and do not change `likeCount` or `appreciationCount`.
