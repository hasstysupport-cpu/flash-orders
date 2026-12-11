# Flash design system

One source, two surfaces: the Expo app and the Next admin. Nothing in either
codebase should hold a colour, a font size, a radius or a spacing value that is
not in here.

## Where it comes from

The palette is sampled from the logo he sent (`assets/images/logo.png`), not
approximated:

| Sampled | Hex | Used as |
|---|---|---|
| red | `#B0131A` | `primary` (the one action colour) |
| amber | `#FDBD03` | `accent` (highlight, badges, route line) |
| black | `#000000` | `background` |

## Files

- `design/tokens.json` — the source. Colours by role, the Rubik type scale with
  line heights measured for Arabic, spacing, radii, elevation, icon sizes and
  button sizes.
- `design/build-tokens.mjs` — generator. Writes:
  - `src/lib/tokens.js` for the app (React Native objects),
  - `admin/app/tokens.css` for the admin (CSS custom properties and the
    `@font-face` rules).
- `design/swatches.html` — the rendered swatch page, generated from the same
  tokens so it cannot go stale.

Run after any change:

```
node design/build-tokens.mjs
```

## Type

Rubik, five real weight files, bundled in `assets/fonts` (app) and
`admin/public/fonts` (admin). Rubik carries Arabic and Latin in one family, so
numbers and Latin names stay in the same face. Line heights are set at roughly
1.45x the size, which is what Arabic needs to avoid clipping ascenders and
descenders at our sizes.

| Token | Weight | Size / line |
|---|---|---|
| display | Bold | 28 / 40 |
| title | Bold | 22 / 32 |
| heading | SemiBold | 18 / 28 |
| subheading | SemiBold | 16 / 26 |
| body | Regular | 15 / 24 |
| bodyStrong | SemiBold | 15 / 24 |
| meta | Regular | 13 / 20 |
| caption | Regular | 11 / 18 |
| button | Bold | 15 / 22 |
| tab | Medium | 10 / 14 |

## Roles, not hex values

`background`, `surface`, `surfaceRaised`, `surfaceSunken`, `border`,
`borderStrong`, `text`, `textMuted`, `textFaint`, `primary`, `primaryPressed`,
`primarySoft`, `onPrimary`, `accent`, `accentPressed`, `accentSoft`, `onAccent`,
`success`, `successSoft`, `warning`, `warningSoft`, `danger`, `dangerSoft`,
`overlay`, `glow`.

A screen asks for a role. When the brand moves, one value changes and both
surfaces follow.

## Buttons and elevation

Three button sizes — `sm` 40 high, `md` 48, `lg` 52 — with radius 10/12/12, the
sizes the big delivery apps use for their primary action. Elevation is `e0` to
`e3`, dark shadows only, because the app is black.

## Rules

1. No hex value in a component. Import from the tokens.
2. No font size outside the scale. If a screen needs a new size, add a step
   here, regenerate, then use it.
3. The admin reads CSS variables; the app reads the JS module. Same numbers.
