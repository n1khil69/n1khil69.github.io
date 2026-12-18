# Design and implementation

## Visual direction

Nikhil's name stretches across warm, subtly textured paper. A glass lens
refracts both the letters and the fine linework above them as it follows
the pointer. The lens can lock in place for a closer look. The name condenses to the NS
initials in the chapter index as the reader scrolls. Orange
marks the current stage in each project drawing. A rotating list of terms
and a stack of engraved cards open the corresponding skill or credential.
The line above “Scroll to explore” turns down the margin as the page
scrolls. It ripples when the pointer crosses it, follows each section
marker and ends at the contact link beside the closing headline.
Motion can be paused and respects the reduced-motion preference.

## Active architecture

`index.html` imports `src/main.js`. The interactive artwork runs in a separate
Three.js chunk. Semantic HTML provides the content and native scrolling.

| File | Responsibility |
| --- | --- |
| `styles.css` | Shared theme tokens, typography, interaction states, and 404 styles |
| `src/main.js` | Navigation dialog, theme preference, and legacy bookmark redirects |
| `src/portfolio.css` | Page layout, responsive sections, typography, and print rules |
| `src/ui/reading.js` | Search, chapter links, annotations, skills and résumé view |
| `src/ui/strand.js` | Margin line and theme transition mask |
| `src/art/hero.css` | Responsive type, paper grain, social links and motion controls |
| `src/art/engraving.ts` | Curved lines shared by the hero and the lens texture |
| `src/art/lens.ts` | Heading texture, glass refraction, dispersion and reflections |
| `src/art/interaction.ts` | GSAP type reveal, scroll transition, pointer tracking and playback |
| `src/art/editorial.ts` and `editorial.css` | Skill selection, credential cards and closing typography |
| `src/art/covers.ts` and `layers.ts` | Pointer-responsive drawings of migration, governance and connections |
| `src/ui/gallery.js` and `src/art/work.css` | Illustrated gallery, compact index and case study layouts |
| `src/ui/project-studies.js` | Project history, stage navigation and interactive SVG diagrams |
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

The WebGL drawing buffer covers the lens and its shadow and is capped at
1,100 pixels per side. A texture of the lettering and engraving is refreshed on layout
and theme changes. Continuous rendering stops when the heading leaves the
viewport, while the tab is hidden, on pause and in reduced motion mode.
The HTML heading remains readable without JavaScript or WebGL 2.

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
