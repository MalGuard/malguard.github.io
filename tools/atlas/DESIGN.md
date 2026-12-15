# MalGuard public interface

## Build and inspect

Use the repository's existing Node and Python toolchain. Serve the built directory so the shared templates and both application bundles are present.

```sh
npm ci
npm run build
python3 -m http.server 8112 --directory _site --bind 127.0.0.1
```

From another terminal, with Playwright's Chromium or local Chromium available, run `node tests/atlas-ui.mjs`. Set `CHROMIUM` to a custom executable if needed. The test only accepts loopback origins. WebKit upgrades requests on some documentation pages to HTTPS. For that run, point `ATLAS_URL` at a local HTTPS static server and pass `--webkit`. Set `ATLAS_LOCAL_TLS=1` only for a temporary local self-signed certificate.

## Structure

- `assets/atlas/foundation.css` owns the color, spacing, measure, type and motion tokens. Geist, Source Serif 4 and Vazirmatn are served locally. A green accent identifies links and local comparisons. The scanner uses the same accent for passing checks, with explicit text and symbols for warnings.
- `render.mjs` composes the shared shell in the public build. `home.mjs` and `pages.mjs` reuse the original content, forms, routes, IDs and scanner handlers. The two app entries keep their native controls and use `apps.css`.
- `agent.mjs` opens the homepage with a static rendering of the three permission checks. Its hotspots are keyboard-operated disclosure buttons. The adjacent simulation calls the existing `checkProposal` on all changes. The request only contains the action type, sample scope and approval. The diagram and the accessible response come from the same three results. The simulation has no live agent connection.
- `#browser-tools` keeps the standalone URL inspector on the home page. Four named examples use the same local inspector as a custom address. Old `#results` and `#release-record` bookmarks follow the matching anchors on `/results.html`.
- `evidence.mjs` uses the existing link review and workspace fingerprint modules. Each pass count applies only to its fixed sample. The SHA-256 comparison removes the final newline from the built-in sample. Neither view reports field performance.
- `studio.mjs` composes the sample controls, conversation and optional coding dialog. `assets/atlas/studio.css` handles layout, type, motion and the handset frame. The CSS illustrations use the 78 × 163.4 mm and 215.5 × 281.6 mm aspect ratios published for iPhone 18 Pro Max and iPad Pro 13-inch (M5). They are original responsive drawings. No Apple marketing assets are shipped.
- `assets/unified-web/site.js` dispatches a local report only after the current check completes. `studio.js` uses that report’s checks, asset and sample text to render a scripted conversation. Both languages use the same result. No prompt or external AI request is sent. The APEX example opens separately in its original sandbox.
- Press Escape to return from either dialog. Hidden samples do not participate in keyboard focus. The laptop and phone layouts keep the action in place on completion. Tabs, reports and the detailed list use real controls.

The variable Manrope WOFF2 in `assets/fonts/` is the full local `manrope.ttf` face compressed losslessly with FontTools. It retains all 678 mapped characters and the 200–800 weight range. The existing OFL file accompanies both formats. No compressor runs during the site build. The home page preloads Manrope, Source Sans 3 and the italic Source Serif 4 face. The Latin italic face is the 400 weight from Fontsource, covered by the accompanying Source Serif 4 OFL.

## File fingerprints

`imprint.mjs` pairs two renders with the first eight characters of their SHA-256 digests. The build looks up the corresponding images and stops if one is missing. Both rendered images are static assets. A visitor can tap, press Space, or drag horizontally across the image. No fingerprint sensor, uploaded file, account or external service is involved.

`imprint.js` synchronizes the interactive comparison and the byte chart. The final line feed is the only change between the inputs. A range input selects the same byte position in either SHA-256 output. The chart and the hexadecimal string show the actual digest. The ridge patterns are an artistic interpretation seeded by that digest. The illustration conveys no security verdict.

If the workspace sample changes, regenerate both WebP files from the updated sample before rebuilding. The optional art source in the handoff archive runs offline and is independent of the web build.

## Demo artwork and timing

The link, note, pen and key were modeled specifically for MalGuard. Each WebP still is paired with an orthographic contour mask from the same model. Keep the 10:9 frame and camera alignment when replacing either file. The stills are 1120 × 1008. The 800 × 720 masks supply alpha for the accent color. No 3D engine runs in the browser.

On desktop, pointer movement reveals the mesh under a circular lens. During a check the mask moves across the object over three 360 ms phases. These are demo timings, independent of actual detection speed. With reduced motion the mask and lens are disabled and the existing short check timing applies. The conversation uses two direct follow-up choices. No gallery or autoplay clock drives this interaction.

The opening fingerprint and the inspector use separate samples. The latter is `sample-note.txt` from the existing link-check module. The HTTP comparison uses that module’s existing address parser and never resolves or opens the address. It deliberately tests a different scheme on the same host.

## Guest assistant and live controls

- `editorial.mjs` applies page-specific reading, directory, trust and workspace layouts. The comparison accepts two 64-character hexadecimal strings. The byte chart is drawn from the existing local digest.
- `concierge.mjs` indexes public prose during the build. Site guides in `answers.mjs` use local matching and retrieval, with no external inference. A local inspection can share its three check flags and mode with the guide, never the entered address. Only the displayed hostname and scheme are derived from that input.
- `assistant.js` serves the guest dialog at `#ask-ai`. It reuses the app’s on-device model loader and anonymous chat client. Model use requires explicit selection and submission. No chat is persisted by this dialog. The local model requires WebGPU and downloads about 985 MB on first use. The static review does not supply online model, account or live scan services.
- Run `node tests/atlas-assistant.mjs` with the same loopback environment as the UI suite. Only this test stubs the remote chat transport. It checks the anonymous request body and verifies no address or earlier question can enter it.

## Reproducible results

The last public composition step lives in `one.mjs`. The sample results page, trust center and security evidence reference share one release record. The build compares the Windows installer bytes against the public release manifest and fails on any discrepancy. Linux and Windows test counts come from that manifest and include skipped checks. They describe engineering tests only.

Workspace uses the original handlers. The shortcuts are `#example-link` for the literal HTTP example, `#example-file` for the bundled text and `#example-short` for the text without its last line break. No address, file or command is taken from a query string. Direct panel links work with the other workspace fragments.

Run `ATLAS_URL=http://localhost:8112 node tests/atlas-captures.mjs` after building and serving the site locally. It captures the workspace and GTA VI checks at 1194 and 390 CSS pixels in Chromium at double device scale. Rebuild to read dimensions from the WebPs. The guide illustrations are separate from product captures.

## Local check and gallery

The link checker reads only the address in the browser. A bare domain is parsed with an assumed HTTPS scheme, recorded as a reason to review. Never count that assumption as proof of encryption. The advanced inspector and GTA VI page have additional, explicitly separate rules.

For review, run these against the local build in addition to the existing suites. The journeys use six exact viewport sizes in light and dark. They block remote calls and simulate an unavailable model. Set CAPTURE_DIR to a local folder to save screenshots. Use a secure loopback origin for WebKit if required by Web Crypto.

```sh
node --test tests/unified-workspace-local.test.cjs
node tests/atlas-journeys.mjs
node tests/atlas-journeys.mjs --webkit
```

Refresh the eight complete browser captures with `node tests/atlas-captures.mjs` after building, then rebuild. The capture script uses ImageMagick 7. Gallery and sample results share the same sources and read the encoded dimensions when rendering.
