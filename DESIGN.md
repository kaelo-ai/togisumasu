# Design: Togisumasu

The locked system. Every later pass reads this first, and the landing page and the app share it.
Change it on purpose; the file is the rule.

## System

- Genre: editorial (the landing page) · app screen (everything behind the sign-in)
- Shape of the first page: the session first, the course map beneath it; the landing page is the Filed map
- Theme: brand (kept) — warm paper, ink, one seal red, Bricolage Grotesque
- Axes: light paper / grotesk-heavy display / neutral ink accent · posture: Restrained
- One idea per screen; the accent is a signal (the seal, a focus ring, one filled control), never a fill.

## Tokens

`public/index.html` `:root` is the source of truth; `public/landing.css` reads the same names.

```css
:root {
  --bg:  oklch(97.8% 0.008 82);   --surface: oklch(99.4% 0.004 82);
  --ink: oklch(21% 0.013 72);     --muted:   oklch(47% 0.014 72);
  --line: oklch(87.5% 0.009 78);  --grid:    oklch(94.5% 0.008 80);
  --paper: oklch(93.5% 0.026 82); --paper-2: oklch(95.6% 0.017 82);
  --seal: oklch(49% 0.145 30);    /* identity only: the 研 mark, a struck accent, the key node */
  --good: oklch(48% 0.10 155);    --bad: oklch(48% 0.16 27);  --mark: oklch(78% 0.14 85);
  --f-display: "Bricolage Grotesque", …;  --f-body: "IBM Plex Sans", …;  --f-mono: "IBM Plex Mono", …;
  --r: 10px;  --radius-control: 8px;
}
```

- **Page scale** (landing): `--text-display` 84px, `--text-section` 52px, `--text-title` 25px, `--text-lead` 21px, body 16px, label 14px.
- **App scale** (fixed, 1.125 ratio, never fluid): 12 · 13 · 14 · 16 · 18 · 20 · 23 · 26 · 30. No display face inside app chrome, labels, buttons or data.
- **Spacing:** 2 · 4 · 8 · 12 · 16 · 24 · 40 · 64 · 96 · 144. Nothing off scale but optical nudges.
- **App container:** 1180px with 32px gutters (prose still capped at 68ch inside it). The landing is 1440/64.

## Controls

- Primary: ink fill, paper ink, 8px radius, 40px app / 48px marketing.
- Secondary: hairline outline, ink text; ghost: text only.
- Inputs: 40px, hairline border, focus ring is an outline in ink, never a border change.
- Eight states on everything: hover, active, focus-visible, disabled (opacity + not-allowed + attribute).

## Layout

- **Shell:** one top bar, 56px, no wrap ever. Brand, course switcher, XP, streak, an account menu, the theme toggle.
- **Home:** the session is the only filled action on the screen, at the top of a two-column body (main + 360px context). The course map is below it, units collapsed except the active one.
- **Skill:** topic header with unit and level, then tabs, then content at a 68ch measure; the practice surface may run to 900px.
- **Practice:** the question owns the screen — one card, the prompt at 26-30px, one Check, feedback that replaces the input rather than stacking under it. Typing is the primary input; the six symbol keys (√ π ^ / ( ) and no-solution) are shortcuts for the characters a phone keyboard buries, not a keypad. A real keypad is a future decision, not a missing piece.
- **Data regions carry four states:** loading (skeleton in the shape of the thing), empty (what belongs here and the one action), error (what broke), full.

## Motion

- Character: still. `--dur-micro` 120ms and `--dur-short` 220ms, `--ease-out` on arrivals; no orchestrated entrances inside the app.
- Only transform and opacity; every motion has a `prefers-reduced-motion: reduce` end state.

## Voice

- The app speaks plainly and briefly: "Check", "Hint", "Next topic", "Two to go". No "Oops", no exclamation marks, no praise inflation.
- Numbers carry their unit and their source; a figure the app computed is labelled as such ("83% of 6 questions").

## Variants

- **The library shelf (Courses).** The book covers are an illustration layer and the one place the app
  may use a wider cloth palette (subject tints: maths, statistics, physics, science) plus the shelf
  wood. It stays inside the page's frame: type is the app's display face, the shelf never becomes the
  page's navigation, and no other screen borrows those colours. If the shelf is ever redrawn, it
  either keeps this exception or comes back to the ink-and-seal palette; it does not drift halfway.

## Exports

`tokens.css` is not used in this project: `public/index.html` `:root` is the single token block and
`public/landing.css` inherits it. Tailwind, DTCG or shadcn blocks are added here on request.
