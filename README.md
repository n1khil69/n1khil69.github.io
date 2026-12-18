# Nikhil Sharma — Identity, by design

Personal portfolio of Nikhil Sharma, Senior Associate, Identity and Access Management at PwC
Acceleration Center India and Saviynt Certified Advanced IGA Professional.

The profile includes an illustrated project gallery, a compact work index, expertise, credentials, and a contact form.

## Develop

Use Node.js 24, matching the deployment workflow.

```bash
npm ci
npm run dev      # http://localhost:5173
npm run build    # production output in dist/
npm run preview  # preview the production build
npm run og       # regenerate the social card and icons
```

Vite builds the HTML and JavaScript and compiles the TypeScript artwork.
The build runs a strict type check before bundling. GSAP animates the name.
Three.js loads separately for the WebGL 2 lens. The name stays visible as
HTML when WebGL or JavaScript is unavailable.
Instrument Sans and IBM Plex Mono are bundled locally via Fontsource. The font
licenses are in `public/fonts/`.

## Interactions

- Move a pointer or touch the name to guide the lens. Click or tap the glass to
  pin it and increase magnification. Click again or press Escape to release it.
  Pause motion or use reduced motion for a still view.
- Scroll to watch the name shrink into the NS mark in the navigation.
- Scroll to reveal the chapter index. Fast scrolling briefly expands
  the index. Select the NS mark to search, or use Ctrl+K or Command+K anywhere.
- Search by project, skill or employer. Arrow keys and Enter navigate results.
- Switch between Gallery and Index to browse the projects. Select a project
  to open its case study. All projects or Escape returns to the same view.
- Select a diagram component or a numbered control to jump to its matching step.
  Toggle annotations or follow a skill link to related work.
- Select Résumé for a concise profile and a downloadable one-page PDF.
  Keep `public/Nikhil-Sharma.pdf` up to date when changing the profile.
- Switch between light and dark themes; the preference is saved when storage is available.
- Open the navigation dialog; Escape dismisses it.
- Send a message through the contact form.

Old playground bookmarks redirect to About. Earlier interaction modules are
retained for the state regression tests and are outside the production build.

## Contact form setup

The contact form posts to FormSubmit for `nikhil.sharma275@gmail.com`.
JavaScript uses its AJAX endpoint with a 20-second timeout; without JavaScript
the form uses a native HTTPS POST. The site includes a honeypot and browser
validation. A celebration appears only after an explicit successful response.
If delivery is unconfirmed, the visitor can retry or copy the current draft
and send it via LinkedIn. Copying a draft leaves the form editable.

**One-time activation is required.** Submit the form from the deployed site,
then open FormSubmit's confirmation email in the recipient inbox and activate
the form. Verify delivery with a further submission after activation. Until this
is done, the site cannot guarantee that messages reach the inbox. Live email
delivery has not been verified as part of these code changes.

The provider's successful response confirms acceptance, not independent inbox
delivery. Automated contact tests stub the transport and never send real email.

## Checks and deployment

`npm run test:miffy` runs state regression tests for blocked/corrupt storage,
outfit persistence, independent day/night state, and unique SVG gradient IDs.
It uses Node's VM-module support and makes no network requests.
`npm run test:contact` checks delivery failures, retry, and confirmed success.

`npm run build` builds both the portfolio and the 404 page. Pushing to `main`
runs `.github/workflows/deploy.yml` and publishes `dist/` to GitHub Pages.

The manual **Visual Check** workflow builds the site, runs
`scripts/visual-check.mjs`, and uploads screenshots. It checks widths of 320,
390, 768, 1280, 1920, and 2560 pixels, horizontal overflow, runtime errors,
navigation, keyboard operation, theme persistence, artwork loading, contact form
validation and mocked submission, and reduced motion.
It requires access to the Playwright Chromium download service.

To run the same checks locally, install the optional test tools, start
`npm run preview` in another terminal, then run:

```bash
npm install --no-save --package-lock=false playwright@1.49.0
npx playwright install chromium
node scripts/visual-check.mjs
```

`BASE_URL` overrides the default preview URL, `http://localhost:4173/`. The script
is a runnable check, not a record that it has been executed against this revision;
use its output or a workflow run to confirm the result.

## Source map

- `index.html`: profile content, semantic sections, disclosures, and dialog.
- `styles.css`: local fonts, shared theme tokens, typography, buttons, motion, and 404 styles.
- `src/ui/reading.js` and `reading.css`: chapter index, search, résumé view and annotations.
- `src/art/`: typography, glass lens, playback, skill controls and credential cards.
- `src/ui/project-studies.js` and `diagrams.css`: interactive project drawings.
- `src/ui/strand.js`: theme transition and scroll path.
- `src/main.js`: navigation, themes, and legacy redirects.
- `src/portfolio.css`: responsive sections and print rules.
- `src/ui/contact-form.js`: confirmed provider success, retry, and in-form failure recovery.
- `public/`: social card, icons, manifest, robots, and sitemap.

See [design.md](design.md) for implementation and accessibility details.
