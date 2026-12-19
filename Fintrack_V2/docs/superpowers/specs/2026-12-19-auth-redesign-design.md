# Auth redesign and OAuth: design record

Date: 2026-12-19
Owner: Team Evatril
Status: UI built. Backend not started (waiting on Neon project details and an explicit OK to enable auth).

## 1. Intent

Redesign the sign-in and sign-up experience and add OAuth (Google, Apple), while replacing the hand-rolled password auth with something safer and smaller.

## 2. Starting point (audited 2026-12-19)

- Backend (NestJS, Prisma): `POST /auth/signup` and `/auth/login`, bcrypt, 1-day JWT, `JwtAuthGuard` on most controllers.
- Client (Next.js 16): `/auth` page, `useAuth` hook, token kept in `localStorage` (`fintrack_token`), 401 handler in `lib/api.ts` redirects to `/auth`.
- Problems found:
  1. JWT secret `secret123` is hardcoded in three places (`auth.module.ts`, `app.module.ts`, `jwt-auth.guard.ts`). `.env` has a `JWT_SECRET` that nothing reads, so tokens can be forged.
  2. Signup form collects first and last name, but the `User` table stores only email and password.
  3. Login returns "User not found" for an unknown email and "Invalid credentials" for a wrong password, which lets people probe which emails exist.
  4. Signup does not sign the user in.
  5. No email verification, password reset, logout on the server, or social login. Token is in `localStorage`. No route protection at the edge.
  6. The old page used a purple Poppins look that matched neither the app nor the brand pages, and had a recruiter demo button that logged in with a hardcoded account.

## 3. Decisions

| Topic | Decision | Reason |
|---|---|---|
| Auth backend | **Option A: Neon Auth (managed Better Auth)** | Database is already Neon. Deletes the most code and gives OAuth without owning security code. |
| Other options considered | B: build in NestJS with `arctic`. C: Better Auth library on Prisma. | B means owning all security code. C has thinner Nest and Fastify glue. |
| Providers | Google first. Apple before the mobile apps ship (App Store rule when other social login exists). | Apple needs the team's own developer credentials. Never typed in chat. |
| Visual look | **FinTrack app tokens** (`globals.css`: `#F2EFEA` base, Geist, Instrument Serif, blue accent, dark ink buttons) | Matches the dock and nav redesign. The Evatril invitation-brand skill (ivory, red, Playfair) is for invitation pages, not this app. |
| Creative direction | **Receipt concept**: dark panel with a tilted till receipt (prints in once, "On track" stamp), form on the right with no card. | One memorable element, specific to money. |
| Randomness | Greeting, tagline, five receipt line items and their amounts are picked per visit, after mount (avoids server/client HTML mismatch). | User asked for more creativity and randomness. Data is illustrative only. |
| Removed from UI | Facebook, Twitter, LinkedIn buttons, recruiter demo button, password-strength bar, framer-motion code. | Off-brand, hardcoded login, no value. |

## 4. What is built

`client/src/app/auth/page.tsx` (about 230 lines, was 748):

- Log in and sign up in one page, switched by a text link.
- react-hook-form and zod validation kept. Labels tied to inputs, errors announced, visible focus, 44px+ targets, reduced motion respected.
- Uses `useAuth` unchanged. After a successful signup the page switches to login.
- Google and Apple buttons show a "coming soon" message until the backend exists.
- Phone: the dark panel shrinks to a top band and the receipt is hidden.
- First and last name are collected but not sent (API stores email and password only).

Checks run: `tsc --noEmit` clean, eslint clean, `/auth` returns 200 in `next dev`. Not yet checked in a browser: hydration, spacing, animation.

Mockup (private artifact): https://claude.ai/artifact/LBR6DRuPzeYvtg9Xkiawrk

## 5. Backend plan (not started)

1. Enable Neon Auth on a dev branch (`auth: true` in `neon.ts`, then `neon deploy`). Needs an explicit OK because it changes cloud state.
2. Backend guard: verify Neon's token against `NEON_AUTH_JWKS_URL` (add `jose`). On first sight of a user id, create the local `User` row with that id. Existing controllers keep working.
3. Delete `AuthService`, login and signup endpoints, the three `secret123` uses, and the `password` column.
4. Client: `/auth` calls `signIn.email`, `signUp.email`, `signIn.social`. `useAuth` shrinks to match. Add trusted domains for each app origin. Store name fields (Neon user profile or local `User`).
5. Turn on the Google and Apple buttons. Apple needs its own credentials and an HTTPS return URL (no localhost).
6. Verify: sign-up, sign-in, sign-out, reload keeps session, protected call returns 401 without a token, email verification code (shared SMTP).

### 5a. Built so far on the backend (2026-12-19, no cloud changes)

- `JwtAuthGuard` now uses `jose` (v5, CommonJS-safe). With `NEON_AUTH_JWKS_URL` set it checks Neon tokens against Neon's public keys. Without it, it accepts legacy HS256 tokens signed with `JWT_SECRET`. It creates the local `User` row on a user's first request. Test: `jwt-auth.guard.spec.ts` (valid, missing, forged, expired).
- `secret123` removed from all three places; everything reads `JWT_SECRET`. `main.ts` loads `.env` first.
- Login now returns one error ("Invalid credentials") for unknown email and wrong password.
- `User.password` is optional in `schema.prisma` (Neon users have none). **`prisma db push` has not been run.** Run it on the dev DB before the first Neon user signs in.
- Still to do: steps 1, 3, 4, 5 above. The client part needs the branch's `NEON_AUTH_BASE_URL`.
- Pre-existing: the two scaffold specs in `modules/auth` fail (missing providers). Not caused by this work.

## 6. Constraints and limits

- Neon Auth is AWS regions only. The project must not use IP Allow or Private Networking. Region choice must fit the 3-region data residency rule.
- Tokens last 15 minutes, EdDSA, no custom claims.
- Old bcrypt accounts cannot be imported. Users would sign up again, and their rows are tied to old user ids. Safe only if current accounts are test data.
- Shared SMTP is for development. Production needs custom SMTP.
- MFA, passkeys and SSO are not available on managed Neon Auth.

## 7. Blockers and open questions

1. Is there a Neon project on AWS for FinTrack, and which region?
2. Are the current local accounts test data only? (If real users exist, plan a migration path first.)
3. The Neon CLI is not installed on this PC. Login must be done by Team Evatril (`! neon auth`).
4. The local dev database is Postgres at `localhost:5434`. Neon Auth needs a Neon branch for dev.
5. The MKB (`Creative:\Claude\MKB\`) was not reachable from this PC, so the MKB change log has not been updated. Add an entry when it is reachable.

## 8. Not doing (for now)

Forgot-password and email-verification screens, MFA, extra providers, a user-data migration tool.
