# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Marketing + registration site for the **Technothon Challenge 2026**, a national innovation
challenge on Sustainable Deep Sea Mining run by NIOT (Ministry of Earth Sciences). Public
content pages plus a Supabase-backed team registration form and an authenticated admin view.

## Commands

Package manager is **bun** (`bun.lock`, `bunfig.toml`); a `package-lock.json` also exists, so npm works too.

```bash
bun install            # or: npm install
bun run dev            # dev server — tries port 8080, falls back to 8081 if taken
bun run build          # production build (Vite + Nitro, Cloudflare target)
bun run build:dev      # build in development mode
bun run preview        # preview the production build
bun run lint           # eslint .
bun run format         # prettier --write .
```

There is **no test runner** configured. Lint is the only automated check — run it before finishing.

## Architecture

This is **TanStack Start** (React 19, SSR) on **Vite 8** — _not_ Next.js or Remix. Do not assume
those conventions. Key implications:

- **File-based routing** lives in `src/routes/`. Every `.tsx` is a route (see `src/routes/README.md`
  for the naming table). `src/routes/__root.tsx` is the only app shell — preserve its `<Outlet />`.
  `src/routeTree.gen.ts` is **auto-generated**; never hand-edit it.
- **`src/routes/_authenticated/`** is a route group (`ssr: false`) gated in `beforeLoad` — it checks
  `supabase.auth.getUser()` and redirects to `/auth` when there's no user. It holds `admin-applications.tsx`
  (the admin panel) and `admin-evaluators.tsx`. `_portal/` is the applicant equivalent (gated on owning an
  `organizations` row, not just a session) and `_evaluator/` the evaluator one.
- **SSR entry is redirected to `src/server.ts`** via `vite.config.ts` (`tanstackStart.server.entry`).
  `src/server.ts` is an error-wrapping SSR handler; `src/start.ts` / `src/router.tsx` complete the setup.

### Lovable-managed project — read before editing config

This project is generated and synced by **Lovable** (`.lovable/`, `AGENTS.md`). Two hard rules:

- **`vite.config.ts` uses `@lovable.dev/vite-tanstack-config`, which already injects** tanstackStart,
  React, Tailwind, tsconfig-paths, Nitro, the `@` alias, dev-only component tagger, `VITE_*` env
  injection, and error-logger plugins. **Do not add these plugins manually** — duplicates break the app.
- **Never rewrite pushed git history** (no force-push / rebase / amend of pushed commits). Commits on
  the connected branch sync back to the Lovable editor, so keep the branch buildable.

`src/lib/lovable-error-reporting.ts` + `error-capture.ts` wire runtime errors back to Lovable; the
root route's `errorComponent` calls `reportLovableError`.

### Styling & design system

- **Tailwind v4, CSS-first.** The entire design system is defined in `src/styles.css` via
  `@theme inline` — there is **no `tailwind.config.js`**. Colors are **oklch only**.
- Use **semantic tokens** (`bg-background`, `text-foreground`, `text-muted-foreground`, `bg-primary`,
  `text-accent`, `bg-card`, …), never raw hex or `text-white`/`text-black`. To add a color: define it
  in both `:root` and `.dark`, then register `--color-<name>: var(--<name>)` in `@theme inline`.
- Custom semantic gradients/shadows live as CSS vars: `var(--gradient-hero)`, `var(--gradient-deep)`,
  `var(--shadow-elevated)`, `var(--shadow-subtle)`.
- **Gradient gotcha (Tailwind v4):** to apply a gradient CSS var as a background you MUST use the
  image type hint — `bg-[image:var(--gradient-hero)]`. Plain `bg-[var(--gradient-hero)]` compiles to
  `background-color: <gradient>`, which is invalid → the element renders **transparent**. That is
  what made the hero/`PageHeader`/footer show near-white text on the light page background (the
  reported "font = background" bug). Shadows via `shadow-[var(--shadow-*)]` are fine as-is.
- **Contrast trap:** `--gradient-hero` / `--gradient-deep` are _always dark_ regardless of theme, but
  `--primary-foreground` flips light↔dark between `:root` and `.dark`. Text placed on these gradients
  must use a **fixed-light** color (e.g. the `.on-dark` / `.text-on-dark` helpers in `styles.css`), not
  `text-primary-foreground`, or it will vanish if dark mode is ever enabled. The header/footer/hero and
  `PageHeader` follow this rule — keep new dark-gradient sections consistent.
- **shadcn/ui**, "new-york" style, in `src/components/ui/` (aliases in `components.json`). Shared
  layout chrome: `src/components/site-layout.tsx` (`SiteLayout` + `PageHeader`), `site-header.tsx`,
  `site-footer.tsx`. `cn()` from `src/lib/utils.ts` merges classes.
- **Editorial display serif** = Playfair Display, **self-hosted** in `public/fonts/*.woff2` with
  `@font-face` at the top of `styles.css` (no external font host — CSP/offline safe). Apply it ONLY to
  large display headings via the `.font-display` utility (hero titles use it directly); body copy stays
  on the system sans for legibility. `.accent-word` tints one word of a display heading in the brand
  accent. To change the display face, swap the woff2 files + `@font-face` `src` — don't add a `<link>`
  to Google Fonts.
- **Page copy is English-only** — a client instruction ("Ensure the entire presentation/website is in
  English only. Avoid using Hindi or any bilingual text."). The ONE deliberate exception is
  `भारत सरकार` in the Government of India masthead (`gov-bar.tsx`), kept because it's statutory GIGW
  government branding rather than page content. Don't reintroduce Devanagari anywhere else — the old
  `.accent-script` Devanagari accent (समुद्रयान / गहराई on the homepage) was removed for this reason.
- **Imagery** is real NIOT / Deep Ocean Mission photography, self-hosted in `public/images/niot/`
  (`niot-logo.png` + four deep-sea `*.jpg`), credited in the footer. Downloaded from niot.res.in (GODL-
  India / courtesy NIOT) — keep the footer credit if you add more. They're `public/` assets referenced
  by absolute path (`/images/niot/…`), so a missing file 404s gracefully. The static/reduced-motion
  hero uses `niot-mooring-deploy.jpg` as its photographic backdrop (see `.hero-container--static
.hero-bg--abyss`).
- **Motion default is FULL, not OS-driven** (`src/lib/motion-preference.ts`). The site does NOT read
  `prefers-reduced-motion` — many users have that OS toggle off for reasons unrelated to motion
  sensitivity (or don't know it exists), which would silently downgrade the experience for them.
  Instead: `getMotionPreference()` returns `"reduced"` only if the user has explicitly opted in via
  `<MotionToggle />` (footer), persisted in `localStorage("technothon:motion")`. The pre-hydration
  inline script (`MOTION_INIT_SCRIPT`, injected in `__root.tsx`'s `<head>`) applies a `.reduce-motion`
  class to `<html>` before first paint so there's no flash of the wrong state — this is why `<html>`
  has `suppressHydrationWarning`: the class intentionally differs between SSR output and the client,
  same pattern as `next-themes`. CSS-level micro-animations (`.reveal`, `.aurora-blob`, etc.) key off
  `html.reduce-motion` (see the block near the end of `styles.css`), NOT `@media
(prefers-reduced-motion)` — don't reintroduce that media query, it's the exact bug this fixed (the
  hero required a `?motion=full` URL hack to override it). New components needing motion primitives:
  `src/components/reveal.tsx` (scroll-in reveal via IntersectionObserver), `src/components/count-up.tsx`
  (animated number counter), and `src/components/countdown.tsx` (live countdown to the next entry in
  `src/lib/milestones.ts`, also consumed by `/timeline`) — all reusable, all respect `.reduce-motion`.
  `handleGlow` in `src/lib/utils.ts` pairs with `.btn-glow` for the cursor-tracking button highlight.
- **No React state on animation hot paths — anywhere.** The hero's rule applies to every animated
  component: `ScrollProgress`, `CountUp`, and `Countdown` all render once and animate by writing
  `textContent`/`transform` through refs (rAF or a drift-corrected per-second timer + WAAPI pulse).
  A `setState`-per-frame version of these shipped once and caused site-wide scroll jank plus a
  counter that restarted from 0 in a loop (unstable effect dep → observer churn). If an animation
  needs per-frame updates, drive the DOM directly; reserve React state for mount-once facts.
- **Immersive WebGL hero** (`src/components/ui/horizon-hero-section.tsx`, exported as `Component`) is a
  Three.js scroll-driven "descent to 6,000 m" used as the homepage hero (`src/routes/index.tsx`).
  Deps: `three`, `@types/three` (`gsap` is installed but currently unused — don't assume it's wired up).
  Architecture rules that make it smooth — keep them intact:
  - **One rAF loop, zero React state on the scroll path.** The loop polls `scrollY`, eases a virtual
    progress value (inertial), and writes camera/uniforms/panel opacity/depth-meter/progress-rail
    directly to the DOM via refs. Never convert these writes back to `setState` — that reintroduces
    per-frame re-renders and the jank the rewrite removed.
  - **Copy panels crossfade on overlapping smoothstep windows** (stacked, dissolving) — not keyed
    remounts at section boundaries.
  - **The water gradient is an in-scene full-screen quad** (`waterMat`, uniform `uP`): EffectComposer's
    render target has no alpha, so the canvas paints opaque black over any CSS backdrop behind it. CSS
    `.hero-bg--*` layers exist only as the SSR/no-WebGL fallback; overlays that must show above the
    canvas (god-ray beams, scrim) sit AFTER it in the DOM.
  - It's **self-contained** (420vh container, sticky 100vh stage, progress from its own offset — the
    rest of the page scrolls normally), SSR-safe, disposes GPU resources on unmount, skips rendering
    while off-screen, and reduced motion (see `motion-preference.ts` above) collapses it to a static
    100vh hero with the CTA on panel 0. `?motion=full|reduced` still overrides both, for quick testing.
  - Intro headline chars are wrapped in atomic `.title-word` spans with real spaces between them —
    per-char `inline-block` spans otherwise line-break mid-word.
- **The whole site is dark — one uniform "water column."** EVERY content page wraps its body in the
  `<DeepSection>` component (`src/components/deep-section.tsx`) — the `.home-deep` gradient + ambient
  aurora — paired with `<PageHeader flush>` so the dark header dissolves into the dark body with no
  light seam. `.home-deep` doesn't just paint a gradient: it **remaps the neutral design tokens to
  dark** (`--foreground`, `--card`, `--border`, `--muted`, `--muted-foreground`, `--background`,
  `--input`) while deliberately leaving the brand tokens (`--accent` seafoam, `--secondary` ocean-teal,
  `--primary`) at their `:root` values. So a page built with ordinary light-mode utilities
  (`text-foreground`, `bg-card`, `border-border`, `text-muted-foreground`) renders correctly on the
  water with NO per-element recolouring — that's why we do NOT use the generic shadcn `.dark` class
  (its palette greys the accent out). To add a new page: `<PageHeader flush …/>` then wrap content in
  `<DeepSection>`, use `.glass-card` for cards, and existing semantic utilities Just Work. Don't
  reintroduce white/`bg-muted` bands or `border-y border-border` between sections — that's the "UI
  divided / half white half black" bug this fixed. `SiteFooter` is flush (no top margin); `PageHeader`
  dissolves via a seam fade unless `flush` is passed.
- **Brand logo** is served from `public/logo.png` (referenced as `/logo.png` by the header, footer, and
  favicon). It's a public asset, not a bundled import, so a missing file 404s gracefully rather than
  breaking the build. Replace `public/logo.png` to change the logo everywhere.
- **Government (GIGW) layer** — the site is an official Government-of-India property, so `SiteLayout`
  renders a `GovBar` (`src/components/gov-bar.tsx`) above the header: emblem slot + "भारत सरकार /
  Government of India · MoES" + a "Skip to main content" link (targets `<main id="main-content">`) +
  an A-/A/A+ text-size control (persisted in `localStorage("technothon:font-scale")`, applied by
  scaling root `font-size`). The emblem is `public/emblem.png` (a transparent placeholder — **replace
  with the OFFICIAL MoES-approved State Emblem asset**; its use is legally restricted). `SiteFooter`
  carries the GIGW footer: policy links, external gov links, "content owned by NIOT", and a
  `LAST_REVIEWED` date constant to bump on content changes.
- **Policy pages** (`/privacy`, `/terms`, `/accessibility`, `/copyright`) all render through
  `src/components/policy-page.tsx` (`PolicyPage`), which stamps a **"Draft — pending legal review"**
  banner on every one. Copy is drafted to GIGW / DPDP-Act-2023 templates but is NOT legally cleared —
  keep the banner until NIOT/MoES counsel signs off. Page-wise site copy for client review lives in
  `docs/PAGE-CONTENT.md` (items marked ✍️ need authoritative values from NIOT before launch).
- **`will-change` containing-block trap:** `.reveal` applies `will-change: transform` while
  animating, then resets to `will-change: auto` once revealed (see `styles.css`). Per spec,
  `will-change: transform` makes an element a containing block for absolutely-positioned
  descendants _even at `transform: none`_ — so leaving it on permanently silently breaks any child
  whose `absolute` positioning is meant to resolve against a further-up ancestor (this broke the
  `/timeline` dot, which is positioned relative to the `<ol>`, not the `<li>`). If you wrap another
  such layout in `<Reveal>`, don't just add `position: relative` to patch it — check whether
  `will-change` is the real cause first.

### Supabase

- Client entrypoints in `src/integrations/supabase/`: **`client.ts`** (browser, lazy Proxy — import
  `{ supabase }`), **`client.server.ts`** (SSR), plus `auth-middleware.ts` / `auth-attacher.ts`.
  `types.ts` is the **generated** DB schema — regenerate it rather than editing by hand.
- Env vars are dual-sourced: `import.meta.env.VITE_SUPABASE_*` on the client, `process.env.SUPABASE_*`
  on the server. Missing vars throw with a "Connect Supabase in Lovable Cloud" message.
- SQL migrations live in `supabase/migrations/` (timestamped). **The applicant data model is
  `organizations` → `phase1_submissions` → `phase2_submissions`** (plus `*_submission_versions` for
  resubmission history). `/register` creates an organization *account*; the proposals themselves are
  submitted from the authenticated portal. The old anonymous `registrations` table and its `/admin`
  screen were removed in `20260717090000_stages_reports_cleanup.sql` — don't reintroduce them.
- **The SOP has THREE selection stages, and they're distinct flags — not one status.** `status` is
  only the workflow state (`submitted`/`under_review`/`rejected`/`withdrawn`). Selection lives in
  `phase1_submissions.is_shortlisted` (top 10 → PoC presentation), `.is_stage1_awardee` (top 4, ₹5 L,
  and the gate that unlocks the DPR form), and `phase2_submissions.is_stage2_awardee` (top 2, ₹50 L).
  These were conflated once (flagging a Stage-I awardee also wrote `status='shortlisted'`), which made
  the client's "Stage I shortlisted teams" and "Stage II awardees" reports impossible to produce —
  don't merge them again. All three are set through `/api/admin/stage-flag`.
- **Content is SOP-driven, not a student hackathon.** Per the official SOP: students are NOT eligible
  (participants are industry / MSME / startup / incubation / faculty / professor); there are two
  independent problem statements; a two-stage award structure (Stage I ≤4 teams × ₹5 L provisional,
  Stage II ≤2 teams × ₹50 L, released milestone-wise; the ₹5 L is released only after Stage-II DPR
  submission); IPR stays with participants. The canonical process flow + eligibility list live in
  `src/lib/stages.ts` (`STAGES`, `ELIGIBLE_PARTICIPANTS`) — consumed by home + `/timeline`. Don't
  reintroduce student-eligibility or the old 6-stage/prize copy.
- **The two problem statements are real content**, not placeholders — from the NIOT brief, in
  `src/lib/problem-statements.ts` (PS I = with vertical riser, PS II = without riser; plus operating
  conditions, objective, common requirements, deliverables). Rendered on the `/theme` route (titled
  "Problem Statements") and referenced by the register PS selector. The **Curtain Raiser event**
  details live in `src/lib/event.ts` (`CURTAIN_RAISER`), surfaced by the homepage banner and the
  `/event` route; the invitation pamphlet is `public/images/curtain-raiser.png` (transparent
  placeholder — replace with the real pamphlet). Event date is TENTATIVE and the stream/QR URL
  (`streamUrl`) is blank pending the client.
  `supabase/setup-new-project.sql` is the consolidated one-paste version for bootstrapping a fresh
  project (the DB is a standalone Supabase project, ref in `supabase/config.toml` — no longer the
  Lovable Cloud instance).
- **Server API layer** (`src/server/api.ts`, mounted in `src/server.ts` ahead of SSR): fetch-shaped
  endpoints built with **`@supabase/server`**'s `withSupabase` — it verifies auth per its `auth` mode
  (user JWT via `SUPABASE_JWKS_URL`) before the handler runs and provides `ctx.supabase` (RLS-scoped)
  - `ctx.supabaseAdmin` (bypasses RLS via `SUPABASE_SECRET_KEY`). Routes are split across
    `portal-api.ts` (applicant), `admin-api.ts`, `evaluator-api.ts` and `phase2-api.ts`. Every admin
    endpoint checks the admin role through the **RLS-scoped** client BEFORE touching the admin client —
    keep that order for new ones. **`SUPABASE_SECRET_KEY` is server-only: never expose it as a `VITE_`
    var and never commit it — `.env` is gitignored for this reason; prod values live in Vercel env
    vars.**
- **Email/SMS — client-provided infrastructure ONLY.** Per the client's explicit instruction, the only
  mail path is the SMTP server NIOT supplies; **never add a third-party provider of our own** (Resend,
  SES, SendGrid, Twilio, …), not even as a temporary stopgap. Same for SMS/OTP: a client-supplied
  gateway only, once DLT + gateway details exist. Everything goes through one `sendEmail()` in
  `src/server/email.ts`, which sends over SMTP (nodemailer — an SMTP *client* library, not a provider;
  it only ever talks to `SMTP_HOST`) when all five `SMTP_*` vars are set, and otherwise logs what it
  *would* have sent and returns `{sent: false}`. Credentials haven't arrived, so **inert is the intended
  state**, not a gap to fill. Callers must surface `sent` rather than claiming delivery. Going live =
  setting the env vars, no code change.
- **RBAC:** `user_roles` table + `has_role()` + RLS enforce admin access at the DB. The
  `_authenticated` route's `beforeLoad` does an explicit own-roles query and passes `isAdmin` via
  route context — do NOT infer roles from RLS query errors: non-admin SELECTs return empty rows, not
  errors.
- **Deployment (Vercel):** `vercel.json` pins `NITRO_PRESET=vercel` (without it the Lovable config
  emits a Cloudflare Worker build that Vercel can't run as functions). Env vars are managed with
  `vercel env`; the project is linked (`.vercel/`).

## Conventions

- Path alias `@/` → `src/`. Prettier + ESLint (flat config, `eslint.config.js`) enforce formatting;
  `prettier` runs as an ESLint rule, so lint failures are often just formatting — run `bun run format`.
- **Forms use `react-hook-form` + `@hookform/resolvers/zod` + the shadcn `Form`/`FormField`/
  `FormItem`/`FormControl`/`FormMessage` kit in `src/components/ui/form.tsx`** (see `register.tsx` for
  the reference pattern) — both are already dependencies, don't reach for plain `useState` +
  `FormData` + hand-rolled `<input>`s again. `mode: "onTouched"` gives validate-on-blur then
  live-on-change, which feels far smoother than only validating on submit. Toast failures via
  **sonner** (`toast` from `sonner`; `<Toaster>` is mounted in `__root.tsx`).
- **Zod messages must be human-readable, not raw Zod defaults** ("Team name is required", not
  "String must contain at least 1 character(s)"). `register.tsx` has small schema-factory helpers
  (`nameField`, `emailField`, `phoneField`, `textField`) that take the field's own label and return a
  schema with per-case custom messages — reuse these for new fields instead of bare `z.string()`.
  Name-like fields reject digits/symbols via `NAME_REGEX`; free-text fields just reject symbols-only
  input via `HAS_LETTER_OR_DIGIT`. Pair invalid fields with `aria-[invalid=true]:border-destructive`
  (already in `fieldClass`) so there's a visual cue beyond the message text.
- Icons are **lucide-react**. Client-only browser APIs (`window`, `IntersectionObserver`, `localStorage`)
  must be guarded for SSR — access them inside `useEffect`, never during render.
