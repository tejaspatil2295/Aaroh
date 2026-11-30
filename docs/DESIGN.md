# Aaroh design system: "Calm ascent"

Aaroh (आरोह) is the rising scale in Indian music. The UI tries to feel like that: calm,
warm, and quietly moving upward. It should read as a personal space, not a task tracker.

Everything below lives in code: tokens in `web/src/index.css`, components in
`web/src/components/ui.tsx`, motion helpers in `web/src/lib/motion.ts`.

## 1. Principles

1. **Calm first.** Warm paper neutrals, one accent, colour used to say *which part of life*
   something belongs to, never for decoration.
2. **Bento, not lists.** Screens are built from tiles of different sizes. Size = importance:
   the hero and today's tasks get 2×2, quick stats get 1×1.
3. **Alive, not busy.** Motion explains change (where did this sheet come from? did that
   count?), lasts 200–350 ms, uses springs, and only moves `transform` and `opacity`.
4. **Never a spinner.** Content-shaped skeletons while loading, three soft dots inside a
   busy button.
5. **Motion is optional.** OS reduce-motion or the in-app switch removes all movement.

## 2. Tokens

### Colour (light / dark)

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#f5f3ee` | `#0b0c0f` | App background (warm paper / ink) |
| `--surface` | `#ffffff` | `#14161b` | Cards, sheets |
| `--surface-2` | `#f0ede6` | `#1c1f26` | Wells, hover, tabs track |
| `--surface-3` | `#e6e2d8` | `#262a33` | Pressed wells |
| `--line` / `--line-strong` | `#e5e0d6` / `#d2ccbf` | `#262a32` / `#363b46` | Borders, dividers |
| `--ink` | `#14161b` (17.9:1) | `#f4f2ed` (16.4:1) | Primary text |
| `--ink-2` | `#444953` (9.3:1) | `#c4c0b7` | Secondary text |
| `--ink-3` | `#686d77` (5.2:1) | `#97938b` (6.0:1) | Meta text (still AA) |
| `--accent` | `#5146e5` "iris" | `#a29bff` | Primary actions, focus, selection |
| `--accent-soft` | `#ecebfd` | `#24214a` | Soft buttons, active dock pill |
| `--glow` | `#f5a524` marigold | `#fbbf24` | Celebrations only: stars, sparks |
| `--good` / `--warn` / `--bad` | `#15803d` / `#b45309` / `#dc2626` | `#4ade80` / `#fbbf24` / `#f87171` | Status |

Contrast ratios are against `--surface`. Every text token passes WCAG AA.

**Module hues.** Each section owns one hue. A tile gets `.tile.hue-<name>`: its background is
`color-mix(hue 8%, surface)` (11% in dark), its border `hue 16%`, its icon chip `hue 15%`.

| Hue | Light | Dark | Section |
|---|---|---|---|
| `plan` | `#6d5dfc` | `#a79fff` | Plan, focus |
| `ai` | `#7c3aed` | `#c4b5fd` | Aaroh AI |
| `money` | `#15803d` | `#4ade80` | Money, side income |
| `invest` | `#0f766e` | `#2dd4bf` | Investments |
| `fitness` | `#ea580c` | `#fb923c` | Fitness, protein, steps |
| `learn` | `#0369a1` | `#38bdf8` | Learning |
| `journal` | `#c2410c` | `#fdba74` | Journal, habits |
| `travel` | `#0e7490` | `#22d3ee` | Travel & moments, water |
| `movies` | `#e11d48` | `#fb7185` | Movies & shows |
| `books` | `#a16207` | `#facc15` | Books |
| `work` | `#475569` | `#94a3b8` | Work, settings |

### Type

| Role | Font | Size / weight |
|---|---|---|
| Display (page titles, greeting, card titles on photos) | Fraunces Variable, SOFT 60 | 30–40 px / 500, −0.02 em |
| UI text | Inter Variable (cv11, ss01, ss03) | 15 px phones, 14 px desktop / 400–500 |
| Labels / eyebrows | Inter | 11–12 px / 600, uppercase, +0.06 em |
| Numbers | Inter tabular | 22–44 px / 600 |

### Shape, space, depth

- Radius: tiles 22 px, sheets 28 px, buttons/inputs 12 px, chips and pills full.
- Spacing: 4 px grid. Tile padding 16 px (phone) / 20 px; bento gap 12 px / 16 px.
- Elevation: `--shadow-1` resting (hairline), `--shadow-2` hover/dock, `--shadow-3` sheets.
  Dark mode adds a 1 px inner top highlight instead of relying on shadow.
- Ambient light: two blurred colour fields (accent + marigold) behind the app, drifting over
  38–46 s. Off with reduced motion.

## 3. Motion

### Durations

| Token | Value | For |
|---|---|---|
| `--dur-instant` | 120 ms | Press down |
| `--dur-quick` | 200 ms | Fades, colour, hover shadow |
| `--dur-base` | 280 ms | Cards rising in, tabs pill, press release, progress |
| `--dur-sheet` | 340 ms | Sheets, shared-element morphs, completion pop |

### Curves

Springs are simulated once (mass 1) and baked into CSS `linear()` easings, so they run on
the compositor like any other easing. Browsers without `linear()` get the cubic-bézier
fallback.

| Token | Spring (stiffness / damping) | Overshoot | Fallback | Used by |
|---|---|---|---|---|
| `--spring-snappy` | 900 / 58 | none | `cubic-bezier(.22,1,.36,1)` | Press release, check reveal |
| `--spring-sheet` | 560 / 40 | 0.6% | `cubic-bezier(.2,1,.3,1)` | Bottom sheets, view-transition groups |
| `--spring-settle` | 700 / 40 | 2.5% | `cubic-bezier(.34,1.3,.64,1)` | Tiles rising, hover lift, tab/dock pill, progress bars |
| `--spring-pop` | 1000 / 30 | 18% | `cubic-bezier(.34,1.8,.64,1)` | Completion tick only |
| `--ease-out` | n/a | n/a | `cubic-bezier(.22,1,.36,1)` | Fades, press down |
| `--ease-in` | n/a | n/a | `cubic-bezier(.4,0,1,1)` | Things leaving |

### Patterns

| Pattern | What moves | How |
|---|---|---|
| Page change | Whole page | View Transitions API: old page fades out 200 ms, new one rises 8 px in 280 ms. Sidebar and dock are excluded so they stay still. Browsers without it: CSS rise. |
| Shared element | Task row → focus view / edit sheet; moment, poster, book → its sheet | `morphOpen(el, update)` gives the tapped element `view-transition-name: morph`, the sheet carries the same name, the browser morphs one into the other on `--spring-sheet` 340 ms. `morphClose` reverses it back into the same card. |
| Sheet | Bottom sheet (phone) / dialog (≥640 px) | `translateY(100%)→0` on `--spring-sheet`; dialog scales from .96 on `--spring-settle`. Backdrop fades 200 ms. |
| Tiles entering | Bento tiles, list rows | `opacity 0→1`, `translateY(10px) scale(.985)→none`, 280 ms, 30 ms stagger (max 210 ms). |
| Hover / press | Interactive tiles, buttons | Hover lifts 2 px and fades in a shadow layer (opacity, not box-shadow). Press squashes to .96–.985 in 120 ms, springs back in 280 ms. |
| Tabs / dock pill | Active indicator | `translateX` (+ `scaleX` for unequal tabs), 280 ms `--spring-settle`. |
| Progress | Bars | `transform: scaleX(v)` 340 ms `--spring-settle`; when the value goes up the bar briefly glows. |
| Number change | Stat values | New value slides up from 40%, 280 ms. |
| Task completion | Round check | Fill turns green, tick pops on `--spring-pop` (scale 0→1, −20°→0), a ring expands ×1.9 and fades, six marigold sparks fly 18 px out, title gets an animated strike-through, 12 ms haptic tap. Optimistic: it happens before the server answers. |
| Book progress | +10 / +25 / page | Bar springs forward and glows; finishing opens a rating sheet. |
| Mark watched | Poster button | Turns green, tick scales up, then a rating sheet. |

Exception: the circular **Ring** animates SVG `stroke-dashoffset` (a paint, not a
composite). It is a 100–200 px element; it is the only one.

### Reduced motion

`prefersReducedMotion()` is true when the OS asks for it **or** Settings → Appearance →
Reduce motion is on (it adds `html.reduce-motion`). Then: no view transitions (state just
changes), all CSS durations become 0.01 ms, ambient light and skeleton shimmer stop, no
haptics. Layout and meaning are identical.

## 4. Component states

| Component | Rest | Hover (pointer) | Pressed | Focus | Disabled / busy | Other |
|---|---|---|---|---|---|---|
| Button primary | Accent fill, soft accent shadow | Brightness 110% | Scale .96 | 2 px accent ring, 2 px offset | 50% opacity / three dots replace icon, `aria-busy` | |
| Button secondary | Surface, `--line` border | `--line-strong`, `--surface-2` | Scale .96 | Ring | 50% | |
| Button soft / ghost | Accent-soft / transparent | Darken / `--surface-2` | Scale .96 | Ring | 50% | |
| Input / select | Surface, `--line` | `--line-strong` | | Accent border + 4 px 18% accent halo | | Error text below in `--bad` |
| Card | Surface, hairline shadow | Interactive: lift 2 px + shadow | Scale .985 | | | |
| Tile | Hue-tinted surface | Interactive: lift + shadow | Scale .985 | | | |
| Tabs | Track `--surface-2`, text `--ink-3` | Text `--ink-2` | Scale .96 | Ring | | Selected: white pill glides in, text `--ink` |
| Chip | Surface, border | Border strong | Scale .96 | Ring | | Active: ink fill, bg text |
| CompleteCheck | 1.75 px ring | Accent ring | Scale .96 | Ring | | Done: green fill + tick; completing: pop + sparks |
| Stars | Outline `--line-strong` | | Scale .96 | Ring | | Filled marigold |
| Sheet | Hidden | | | Escape closes; scroll locked behind | | Grabber on phones; morph variant has no slide |
| Skeleton | Tinted block, shimmer 1.4 s | | | | | Static when motion is reduced |
| Photo | Tinted placeholder | Card hover zooms photo 1.03 | | | | Fades in 280 ms once decoded |
| Empty | Dashed outline, hue icon chip, one action | | | | | |

## 5. Layout

- **Phone:** content in one column with 16 px gutters, floating glass dock (Today, Plan,
  Explore, Money, AI, More) 12 px above the bottom edge; "More" opens a sheet of hue tiles.
- **Desktop (≥1024 px):** 248 px sidebar grouped into core and *Life*, with a gliding
  active pill; content max 1152 px, 4-column bento.
- **Today bento:** hero (greeting, day score, next-up focus launcher, week chart) 2×2 ·
  today's tasks 2×2 · money, protein, learning, steps 1×1 · water and workout 1×1 · AI
  briefing 2×2 · habits 2×1 · latest moment photo + reading + watching · goals · work.

## 6. Travel, movies and books

- **Travel & moments** (`/experiences`): photo-first bento. Favourites and every fifth
  moment take a 2×2 tile. Moments without photos get a generated "postcard" gradient in
  their hue. Photos come from the phone camera or gallery (`<input capture>` / `multiple`,
  handled by Capacitor's WebView file chooser), are resized on the device to 1600 px JPEG
  (~250–400 KB) and stored in Postgres (`UPLOAD_STORAGE=database`), so they survive Render's
  ephemeral disk. Served with `Cache-Control: private, immutable`.
- **Movies & shows**: generated posters (deterministic gradient per title, no third-party
  art), Continue watching row, one-tap "Mark watched" → rating sheet.
- **Books**: generated covers with a spine, reading cards with +10/+25/page input, a year
  tile with a daily quote from your saved lines, shelves for want/finished/set aside.
