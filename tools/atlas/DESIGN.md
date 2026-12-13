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

- `assets/atlas/foundation.css` owns the color, spacing, measure, type and motion tokens. Manrope, Source Serif 4 and Vazirmatn are served locally. The burgundy accent comes from the existing flat mark.
- `render.mjs` composes the shared shell in the public build. `home.mjs` and `pages.mjs` reuse the original content, forms, routes, IDs and scanner handlers. The two app entries keep their native controls and use `apps.css`.
- The opening spread places a working simulation against an illustrated landscape. Apple's product focus informed its scale. Anthropic and Claude inspired the editorial rhythm. OpenAI and ChatGPT informed the separation between navigation and task controls. The artwork and component compositions are specific to MalGuard.
- `evidence.mjs` uses the existing link review and workspace fingerprint modules. Each pass count applies only to its fixed sample. The SHA-256 comparison removes the final newline from the built-in sample. Neither view reports field performance.
- Playback begins on request. The gallery uses eight seconds per image, pauses outside the viewport or in a hidden tab and stops at the last image. Selecting a view or opening its enlarged screenshot stops playback. Arrow keys move between views. Escape closes either dialog.

## Refreshing the six walkthrough images

Run `node tests/atlas-ui.mjs --refresh-screens` with the local build still running. This explicit option uses Chromium to capture the address check, file sample, GTA Guard walkthrough, example.invalid inspection, policy example and session history. Review the changes to `assets/atlas/screens`, then build again. No credentials, uploaded files or external scan requests are needed.

The static preview cannot provide server-side sessions, live AI, live scan services or the private iPhone preview.
