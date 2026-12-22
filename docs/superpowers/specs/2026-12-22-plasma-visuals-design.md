# Plasma visuals: hub redesign

Approved 2026-12-22. Branch `plasma-visuals`.

## Why

The hub's best images are its machine renders, and the page hides them: the
atlas list has no pictures, one MinimaK SPM1 picture appears four times, and the
hero opens on a small machine with no plasma visible.

## Approaches

1. Polish spacing and colour only. Quick, but keeps the list without pictures
   and the repetition.
2. **Rebuild the page around the renders (chosen).**
3. Live 3D models on the home page. Too slow on student laptops and phones.

## Design

- **Colour.** Ground stays black and bone white. `--accent` follows the selected
  machine and colours field lines and active controls. Each machine's value is
  sampled from its own render, then lifted for contrast on black: SPM1 copper
  (coils), WEST pink, W7-X violet, Magnum-PSI magenta. It lives in `devices.json`.
- **Hero.** One large machine bleeding off the right edge, WEST cutaway first.
  The switcher is four small machine pictures with names.
- **Atlas.** Four picture panels sized to their machines: SPM1 tall, WEST and
  W7-X side by side, Magnum-PSI wide. Name, type, one key number, open button.
- **Take apart.** Unchanged except a larger machine and no lines behind text.
- **Capabilities.** The second SPM1 viewer goes. Component numbers sit beside a
  close-up render of the selected component.
- **Devices.** Larger unboxed images, less empty space, exploded view first.
- **Field lines** live only in the hero and fade out before the text.

## Out of scope

Device repositories, new pages, the Vercel setup, 3D on the home page.

## Checks

- Every machine selects in the hero by mouse and keyboard; image, caption,
  field and accent change together.
- No sideways scroll at 375, 768, 1440 and 1920 px.
- Text contrast at least 4.5:1, including accent on black.
- Reduced motion shows the finished page without animation.
- `vite build` passes.
- A device in `devices.json` without a hero, key number or accent still renders.
