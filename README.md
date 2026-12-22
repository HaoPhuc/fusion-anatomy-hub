# Fusion Anatomy — hub

A directory site for interactive, take-apart anatomy studies of fusion
devices, built for students. Deployed at
`https://fusion-anatomy-hub.vercel.app`.

**Each device lives in its own repository.** This hub is the site students
visit: it lists the machines and serves each device's anatomy at its own
path. The hub never edits a device repo — it pulls them in at build time.

```text
fusion-anatomy-hub            ← this repo → deployed to Vercel
  devices.json                ← the registry: one entry per device repo
  scripts/sync-devices.mjs    ← build step: clone + copy each device into public/
  index.html, src/            ← the directory (home) page
  public/devices/<id>/        ← each device's site, copied verbatim at build time

device repos (one per machine, owned by whoever builds it):
  minimak-spm1-anatomy        → served at /devices/spm1/
  <next-device-repo>          → served at /devices/<id>/
```

## How it works

1. `devices.json` lists every device: its repo URL, the `ref` to build from,
   what to exclude, its card copy and thumbnail.
2. `npm run build` (run by Vercel on every deploy) executes
   `scripts/sync-devices.mjs && vite build`. The script clones each device
   repo at its pinned ref, copies it into `public/devices/<id>/` minus the
   excluded files, and Vite builds the directory page around them.
3. Device pages keep working exactly as they do standalone: their asset
   links are relative and their scripts are self-contained.

## Adding a device

1. Build the device as a self-contained static site in its own repo (one
   `index.html` with relative links, like `minimak-spm1-anatomy`). No build
   step or `package.json` required.
2. Add an entry to `devices.json`:

   ```json
   {
     "id": "spm2",
     "name": "MinimaK SPM2",
     "kind": "…",
     "description": "…",
     "repo": "https://github.com/HaoPhuc/<repo>",
     "ref": "main",
     "exclude": ["notes"],
     "thumb": "/devices/spm2/thumbs/light/vessel.webp",
     "links": []
   }
   ```

3. Add the machine to `families` in the same file. That entry drives the hero
   switcher and the atlas panel. All of these fields are optional:

   | Field | Use |
   |---|---|
   | `accent` | Colour sampled from the render; at least 4.5:1 on black |
   | `keyFigure` | `["3.7 T", "toroidal field"]`, shown on the atlas panel |
   | `hero`, `heroSmall`, `heroThumb` | Transparent cutaway, 1800, 900 and 240 px wide |
   | `featured` | `true` on the one machine the hero opens with |

   In a device's `views`, add `"fit": "whole"` to any render taller than it is
   wide, so it is not cropped.

   `node scripts/render-devices.mjs <name> --hero` and
   `node scripts/render-closeups.mjs` produce the images.

4. Merge to `main`. Vercel redeploys and the new machine appears in the
   directory at `/devices/spm2/`.

## Pinning versions

`ref` accepts a branch name (`main` — the device's latest content ships on
the hub's next deploy) or a commit SHA (frozen until you bump it). Pin to a
SHA when a device must stay stable during a teaching period; bump when it
has changed.

## Deploying

The repo is wired for Vercel's auto-detection (Vite, `npm run build`,
`dist` output). To connect it:

1. vercel.com → **Add New… → Project** → import `HaoPhuc/fusion-anatomy-hub`.
2. Accept the detected settings and deploy. Every push to `main` redeploys.

## Local development

```bash
npm install
npm run dev       # syncs devices, then serves at http://localhost:5173
npm run build     # syncs devices, builds dist/
npm run preview   # serves the production build
```

The first sync clones each device repo into `.devices/` (gitignored);
subsequent runs fetch and hard-reset to the pinned ref.
