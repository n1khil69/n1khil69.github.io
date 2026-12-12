# Design and implementation

## Visual direction

Nikhil's name and role sit beside a rotating particle knot. Holding the knot
reveals a network of identities, roles and applications. Scrolling draws the
particles along the lower rule and into the numbered chapter index. A line
in the margin ends at the contact link. The footer assembles the NS initials.
Motion can be paused and respects the reduced-motion preference.

## Active architecture

`index.html` imports `src/main.js`. The active browser graph has no third-party
runtime libraries: animation, interaction, and scrolling use browser APIs.

| File | Responsibility |
| --- | --- |
| `styles.css` | Shared theme tokens, typography, interaction states, and 404 styles |
| `src/main.js` | Navigation dialog, theme preference, and legacy bookmark redirects |
| `src/portfolio.css` | Page layout, responsive sections, typography, and print rules |
| `src/ui/reading.js` | Search, chapter links, annotations, skills and résumé view |
| `src/ui/strand.js` | Margin line, footer signature and theme transition mask |
| `src/ui/particle-field.js` | Hero geometry, playback and hold interaction |
| `scripts/make-og.mjs` | Generates the share card and app icons |
| `src/ui/contact-form.js` | Contact submission, verified provider success, failure/retry, and in-form failure recovery |
| `404.html` | Script-free error page sharing the visual language |

Vite builds the two HTML entries for hosting at the domain root. The deployment
workflow uses Node.js 24. No preloader, custom scroll engine, or WebGL context is
needed to read the page.

## Responsive layout and performance

Fluid gutters and type scale between compact phones and wide screens. On phones
the hero, career panels, and contact columns stack. The desktop header links to
sections directly and smaller screens use a dialog. Native scrolling and semantic
links preserve ordinary browser navigation.

Older playground bookmarks redirect to About.

Navigation uses a native dialog with Escape and focus restoration. The page has
expandable work history, a skip link, visible focus, form labels, and
responsive grids. Core profile content remains readable without JavaScript.

## Contact delivery details

The contact form submits through FormSubmit's AJAX endpoint, with a native POST
fallback when JavaScript is off. It validates input, includes a honeypot, times
out after 20 seconds, and shows success only for an explicit successful response.
Failed or uncertain delivery preserves the note and offers retry.

FormSubmit requires the recipient to activate the form using a confirmation
email triggered by the first submission from the deployed site. No private
credentials are stored in the repository. The owner must activate and then
verify real inbox delivery separately; automated checks mock the POST and never
contact the live delivery endpoint.

## Verification

Run `npm run build` before reviewing the production preview. The manual Visual
Check workflow captures desktop and mobile screenshots and checks the resulting
page at 320, 390, 768, 1280, 1920, and 2560 pixels. Its checks cover document overflow,
runtime errors, disclosure expansion, mobile dialog focus and dismissal, theme
persistence, contact form validation and a mocked POST, reduced motion, direct links, and a script-free
profile. Screenshots support visual
review; automated checks do not claim a complete accessibility audit.
