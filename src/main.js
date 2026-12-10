// Renders one row per device from devices.json (the single source of truth:
// the same file drives the build-time sync in scripts/sync-devices.mjs),
// mounts the plasma swirl, and reveals sections as they are scrolled into view.

import devices from '../devices.json';
import { mountPlasma } from './plasma.js';

mountPlasma(document.getElementById('plasma'));

const root = document.querySelector('.machines');

for (const device of devices.devices) {
  const row = document.createElement('article');
  row.className = 'machine reveal';

  const entry = device.entry ?? 'index.html';
  const href = `/devices/${device.id}/${entry}`;

  const links = (device.links ?? [])
    .map(
      (link) =>
        `<a class="machine-link" href="${link.href}">${link.label}</a>`
    )
    .join('');

  const strip = (device.gallery ?? [])
    .map(
      (part) => `
      <figure class="part">
        <img src="/devices/${device.id}/thumbs/light/${part.file}.webp" alt="Render of the ${device.name}'s ${part.label.toLowerCase()}" width="512" height="512">
        <figcaption>${part.label}</figcaption>
      </figure>`
    )
    .join('');

  row.innerHTML = `
    <div class="machine-copy">
      <h3 class="machine-name">${device.name}</h3>
      <p class="machine-kind">${device.kind}</p>
      <p class="machine-desc">${device.description}</p>
      <div class="machine-actions">
        <a class="open" href="${href}">Open the ${device.name} anatomy</a>
        ${links}
      </div>
    </div>
    <div class="part-strip">${strip}</div>
  `;

  root.append(row);
}

// Reveal each section only as it is scrolled into view (deep margin so the
// machines genuinely arrive on the first scroll, not on load).
const revealables = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const seen = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          seen.unobserve(entry.target);
        }
      }
    },
    { rootMargin: '0px 0px -32% 0px' }
  );
  revealables.forEach((el) => seen.observe(el));
} else {
  revealables.forEach((el) => el.classList.add('in'));
}
