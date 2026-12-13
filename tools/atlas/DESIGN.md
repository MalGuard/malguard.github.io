# MalGuard public interface

## Build and inspect

Use the repository's existing Node and Python toolchain. Serve the built directory so the shared templates and both application bundles are present.

```sh
npm ci
npm run build
python3 -m http.server 8112 --directory _site --bind 127.0.0.1
```

From another terminal, with Playwright's Chromium or local Chromium available, run `node tests/atlas-ui.mjs --full`. Set `CHROMIUM` to a custom executable if needed. The test only accepts loopback origins. WebKit upgrades requests on some documentation pages to HTTPS. For that run, point `ATLAS_URL` at a local HTTPS static server and pass `--webkit`. Set `ATLAS_LOCAL_TLS=1` only for a temporary local self-signed certificate.

## Structure

- `assets/atlas/foundation.css` owns the color, spacing, measure, type and motion tokens. Manrope, Source Serif 4 and Vazirmatn are served locally. A green accent identifies links and local comparisons. The scanner uses the existing mark’s burgundy within the sunset illustration.
- `render.mjs` composes the shared shell in the public build. `home.mjs` and `pages.mjs` reuse the original content, forms, routes, IDs and scanner handlers. The two app entries keep their native controls and use `apps.css`.
- The home page opens with an interactive illustration of the sample file’s fingerprint. The demo link moves to the existing scanner on its illustrated landscape. The scanner moves into its dialog on expand, keeping the same controls and session.
- `evidence.mjs` uses the existing link review and workspace fingerprint modules. Each pass count applies only to its fixed sample. The SHA-256 comparison removes the final newline from the built-in sample. Neither view reports field performance.
- Playback begins on request. The gallery uses eight seconds per image, pauses outside the viewport or in a hidden tab and stops at the last image. Selecting a view or opening its enlarged screenshot stops playback. Arrow keys move between views. Escape closes either dialog.

The variable Manrope WOFF2 in `assets/fonts/` is the full local `manrope.ttf` face compressed losslessly with FontTools. It retains all 678 mapped characters and the 200–800 weight range. The existing OFL file accompanies both formats. No compressor runs during the site build. The home page preloads both lead fonts to keep the heading and actions stable while they load.

## File fingerprints

`imprint.mjs` pairs two renders with the first eight characters of their SHA-256 digests. The build looks up the corresponding images and stops if one is missing. Both rendered images are static assets. A visitor can tap, press Space, or drag horizontally across the image. No fingerprint sensor, uploaded file, account or external service is involved.

`imprint.js` synchronizes the opening comparison and the byte chart. The final line feed is the only change between the inputs. A range input selects the same byte position in either SHA-256 output. The chart and the hexadecimal string show the actual digest. The ridge patterns are an artistic interpretation seeded by that digest. The illustration conveys no security verdict.

If the workspace sample changes, regenerate both WebP files from the updated sample before rebuilding. The optional art source in the handoff archive runs offline and is independent of the web build.

## Refreshing the six walkthrough images

Run `node tests/atlas-ui.mjs --refresh-screens` with the local build still running. This explicit option uses Chromium to capture the address check, file sample, GTA Guard walkthrough, example.invalid inspection, policy example and session history. Review the changes to `assets/atlas/screens`, then build again. No credentials, uploaded files or external scan requests are needed.

The static preview cannot provide server-side sessions, live AI, live scan services or the private iPhone preview.
