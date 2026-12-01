# Mohamed Jafir Ashraf — portfolio

A single-page, editorial portfolio for a full-stack AI developer. Static HTML, CSS and JavaScript — no build step, no framework, no external requests.

## Files

- `index.html` — content and structure
- `styles.css` — design tokens, layout, themes, motion
- `script.js` — theme, mobile menu, scroll reveals, counters, project accordion
- `scene.js` — the WebGL hero object (dependency-free)
- `assets/fonts/` — self-hosted Space Grotesk, Inter and JetBrains Mono (latin subsets)
- `resume.pdf` — add your résumé here (the download links point to it)
- `README.md` — this file

## Design

- **Editorial layout:** numbered sections, large display type, thin rules, generous whitespace.
- **Type:** Space Grotesk for display, Inter for body, JetBrains Mono for labels and metadata.
- **Colour:** near-black by default with a lime accent; an off-white light theme is one click away. The choice is stored in `localStorage`.
- **Skills:** six icon-led categories instead of logo images.
- **Work:** five expandable project rows — summary, description, features, my part and stack.
- **Contact:** no form. Direct email, GitHub, LinkedIn and résumé links.
- **3D:** a slowly turning wireframe icosahedron with an octahedron core sits at the top-right of the hero. It is drawn with hand-written WebGL in `scene.js`, so there is still no library, CDN or network request for it. It pauses off-screen, follows the light/dark accent colour and holds still for `prefers-reduced-motion`.
- **Motion:** hero line reveal, pointer-reactive glow, marquee, scroll reveals, metric counters and hover states. All motion respects `prefers-reduced-motion`.

## Preview

Open `index.html` directly, or serve the folder:

```bash
python -m http.server 4173
```

Then visit http://127.0.0.1:4173/.

## Editing

- **Copy and links:** `index.html`. Each project is a `<details class="project">`; duplicate one to add another.
- **Colours, type and spacing:** custom properties at the top of `styles.css`. Light-theme overrides live under `[data-theme="light"]`.
- **3D hero object:** `scene.js`. The outer shape, core, spin speeds and alpha levels are set in the `meshes` array; it reads `--accent` so theme changes apply automatically.
- **Résumé:** put `resume.pdf` next to `index.html`. Both the header and hero buttons use it.
- **Fonts:** `@font-face` rules are at the top of `styles.css`; preloads are in the `<head>` of `index.html`.

## Deploy

Upload the whole folder to any static host: GitHub Pages, Netlify, Cloudflare Pages or Vercel. Keep the `assets/` folder next to `index.html`.

## Content still to confirm

- Add `resume.pdf` so the download buttons work.
- Confirm total experience (5.5+ years overall / 4+ at CleverBrain) and the CleverBrain start date; the timeline currently reads 2021 — Present.
- Add one measurable result per project (users, time saved, scale) when available.
- The Dubai AI Festival outcome, if it should be listed as an achievement.
- A profile photo is intentionally not used in this design.
