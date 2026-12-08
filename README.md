# Nikhil Sharma — Identity, by design

Personal portfolio of Nikhil Sharma, Senior Associate, Identity and Access Management at PwC
Acceleration Center India and Saviynt Certified Advanced IGA Professional.

The profile includes a chronological work history, expertise, credentials, and a contact form.

## Develop

Use Node.js 24, matching the deployment workflow.

```bash
npm ci
npm run dev      # http://localhost:5173
npm run build    # production output in dist/
npm run preview  # preview the production build
npm run og       # regenerate the social card and icons
```

The browser entry uses vanilla HTML, CSS, and JavaScript with no third-party
runtime libraries. Vite handles development and production builds. Google Fonts
provides Barlow Condensed, DM Sans, and IBM Plex Mono with system fallbacks.

## Interactions

- Expand work history entries to read about each role.
- Expand expertise with native disclosure controls.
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
Failure, activation, and uncertain delivery states preserve the visitor's note,
enable retry without displaying a direct email address. No API key or server secret is included.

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
- `styles.css`: shared theme tokens, typography, buttons, motion, and 404 styles.
- `src/main.js`: navigation, themes, and legacy redirects.
- `src/portfolio.css`: responsive sections and print rules.
- `src/ui/contact-form.js`: confirmed provider success, retry, and in-form failure recovery.
- `public/`: social card, icons, manifest, robots, and sitemap.

See [design.md](design.md) for implementation and accessibility details.
