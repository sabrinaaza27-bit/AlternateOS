# AlternateOS landing page design and motion

Visual thesis: one familiar execution opens into alternate software realities. Preserve the original mark, near-black/violet identity and clear product language. Use a generous typographic hero with an authored branching data graphic; keep cyan to small observation nodes. Follow it with a six-stage investigation, an educational condition map, the actual workspace, evidence principles, questions and one repeated Launch App action.

The hero and two diagrams are original SVG data graphics, not copied reference artwork or generated product evidence. The showcase asset is the existing, authentic 1600×1275 local workspace capture from 2 December 2026; its caption explicitly identifies historical QuantumCart records. It preserves the balanced graph, detached inspector and bottom console. The landing page does not create another dashboard, target application, backend, authentication flow or testing engine.

## Reference review and compatibility

The requested five skill names were not installed in the available local catalog. Their current playbooks were read from [MengTo/Skills](https://github.com/MengTo/Skills): landing-page, cinematic-scroll-storytelling, cinematic-gsap-lenis-motion-system, animation-on-scroll and build-awwwards-quality-sites. Their MIT-licensed guidance informed hierarchy, restraint and cleanup; no installer or third-party repository script was run. Existing product constraints take priority: existing Lucide icons are reused, React/Vite retained, and no decorative shader or generated product mockup was introduced.

| Reference | Inspection and choice |
| --- | --- |
| [React Bits](https://github.com/DavidHDev/react-bits) | Reviewed Beams implementation and MIT + Commons Clause license. Its WebGL shader is unnecessary for this data-branch story; no component/source or dependency was incorporated. |
| [Magic UI](https://github.com/magicuidesign/magicui) | Reviewed animated-beam source and MIT license. It depends on Motion and project-specific helpers. Original fixed-coordinate SVG avoids a second motion library and layout-measurement machinery. |
| [Aceternity](https://ui.aceternity.com/explore) | Reviewed explore/spotlight documentation and its Tailwind-dependent implementation. Shell retrieval of the component page was denied, but browser search access succeeded. No paid template, code or asset was adopted; license clearance for incorporation was therefore not assumed. |
| [Motion Primitives](https://github.com/ibelick/motion-primitives) | Reviewed text-effect source; it imports motion/react and helper aliases. The license endpoint could not be verified in the review, so no source was used. |
| [Lenis](https://github.com/darkroomengineering/lenis) | Reviewed official integration guidance, package peer compatibility and MIT license. Exact version 1.3.30; React peer ≥17 is compatible with this React 19 app. |
| [GSAP ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/) | Exact GSAP 3.15.1, framework-independent. Reviewed its [standard no-charge license](https://gsap.com/standard-license); this product landing page is not a visual animation builder. |

Only GSAP and Lenis were added for motion, using installation with scripts disabled. A later, separately justified server-only pg driver supports Supabase connection preparation; it is not part of the landing bundle. No Tailwind, Motion, WebGL, external font, stock illustration, fake testimonial or invented platform statistic was added.

## One motion owner

landing-motion.ts owns GSAP, ScrollTrigger and the sole Lenis instance. It loads dynamically only while motion is enabled. A scoped gsap.context records animations and triggers. The GSAP ticker drives Lenis on fine-pointer desktop; touch/mobile retain native scrolling. There are no pinned scenes or navigation scroll traps. CSS handles small control transitions; SVG beam stroke motion is the limited connection-drawing exception to transform/opacity animation.

The hero word reveal keeps one accessible unsplit headline and a readable static state. ScrollTrigger advances a CSS-sticky diagram through the six actual story sections. Native buttons toggle the clearly labeled educational model and expose pressed/live states. The model never calls experiment APIs or emits execution evidence. A bounded desktop pointer response and magnetic CTA movement remain additive. Beam animation pauses offscreen and on document hide. A visible Pause motion control disposes animations and Lenis; reduced-motion users skip the motion import entirely. Listeners, observers, image/font refreshes, ticker callbacks and contexts are cleaned up on unmount or preference changes.

The root landing route is independent of a backend health request. ProductGate and the existing workspace module load only when entering application routes; main.tsx is now a small entry point and the original workspace implementation was moved intact to workspace-app.tsx. Launch App always uses /app: normal local mode reaches real account/workspace routing, while frontend-only mode honestly explains that backend setup is pending. No unavailable sign-in is simulated.

## Accessibility and performance review

After implementation, the requested [web-design-guidelines](https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines) playbook and its bundled command.md rules were read and applied. The bundled rule snapshot SHA-256 matched d246b026f4f29b5823a9cc857f9edf3d2507002e055e32040cadeaf3b38e0234. Review scope: landing.tsx, landing.css, landing-motion.ts, entry routing and noscript fallback. This is not a whole-product accessibility certification.

- landing.tsx: semantic links/buttons, one accessible h1, heading hierarchy, keyboard skip link, pressed/live states, image alt/caption and explicit dimensions; six native FAQ disclosures; educational and historical evidence disclosures.
- landing.css: visible focus, touch targets, no transition:all, responsive 320/390/820/1500 layouts, reduced-motion final states and readable static text. Fixed an inherited 360px body minimum specifically for landing pages.
- landing-motion.ts: optional/lazy motion, native mobile scroll, cleanup, reduced-motion bypass, pause control and offscreen/hidden animation pause. No custom cursor or scroll hijacking.
- index.html: matching dark theme color, zoom-preserving viewport, meaningful native noscript fallback. The interactive product still requires JavaScript.

No unresolved blocking finding was identified within that review scope. Real browser checks cover focus, native scrolling, toggle keys, pause/resume, direct app navigation and reduced motion. This is a source/manual/browser review, not an automated axe or screen-reader certification. Browser/device coverage is local sandboxed Chromium; Safari, Firefox and physical mobile checks remain unverified.

Normal production output observed in validation: initial JS about 253.6 kB (79.8 kB gzip), optional motion 138.2 kB (51.1 kB gzip), and the historical screenshot 551 kB, lazy loaded with dimensions. Dashboard/evidence code is deferred; the previous oversized initial chunk warning disappeared after splitting. Initial desktop CLS was 0 in local acceptance, not a field/Lighthouse score. The upstream module-directive advisory remains. Exact commands/results and screenshots are in ../experiments/LANDING_VERIFICATION.md.


## Owner motion update — 5 December 2026

The owner requested removing the pause/stop button and continuous looping animation. The control and paused state were removed; the SVG beam tween now loops without application-controlled offscreen/visibility pauses. OS reduced-motion remains supported. The former pause/resume acceptance source was updated to require no stop control, but no new browser acceptance was run. Earlier accessibility-review conclusions above describe the earlier revision; removal of the pause control is an accessibility limitation for visitors who cannot change their OS motion setting.
