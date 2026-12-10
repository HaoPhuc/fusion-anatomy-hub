// Builds the directory: device chapters from devices.json (the single source
// of truth, also driving scripts/sync-devices.mjs), the split-letter headline,
// the chapter tabs, and the plasma stage.

import devices from '../devices.json';
import { mountPlasma } from './plasma.js';

document.documentElement.classList.add('js');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- plasma: one stage per chapter ----------
mountPlasma(document.getElementById('plasma'), [
  { id: 'intro',    x: 0.62, y: 0.5,  scale: 1.0,  alpha: 1 },
  { id: 'machines', x: 0.78, y: 0.38, scale: 0.62, alpha: 0.4 },
  { id: 'more',     x: 0.72, y: 0.3,  scale: 0.7,  alpha: 0.28 },
]);

// ---------- headline: letters rise like the reference's ----------
const h1 = document.getElementById('headline');
if (h1) {
  const text = h1.textContent.trim();
  h1.setAttribute('aria-label', text);
  h1.textContent = '';
  let i = 0;
  for (const word of text.split(' ')) {
    const w = document.createElement('span');
    w.className = 'word';
    w.setAttribute('aria-hidden', 'true');
    for (const ch of word) {
      const c = document.createElement('span');
      c.className = 'ch';
      c.textContent = ch;
      c.style.transitionDelay = `${0.15 + i * 0.026}s`;
      w.append(c);
      i++;
    }
    h1.append(w, ' ');
  }
  requestAnimationFrame(() => requestAnimationFrame(() => h1.classList.add('in')));
}

// ---------- device chapters ----------
const list = document.querySelector('.machine-list');

for (const device of devices.devices) {
  const el = document.createElement('article');
  el.className = 'device reveal';

  const entry = device.entry ?? 'index.html';
  const href = `/devices/${device.id}/${entry}`;

  const links = (device.links ?? [])
    .map((link) => `<a class="device-link" href="${link.href}">${link.label}</a>`)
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

  el.innerHTML = `
    <div class="device-copy">
      <h3 class="device-name">${device.name}</h3>
      <p class="device-kind">${device.kind}</p>
      <p class="device-desc">${device.description}</p>
      <div class="device-actions">
        <a class="open" href="${href}">Open the ${device.name} anatomy</a>
        ${links}
      </div>
    </div>
    <div class="part-strip">${strip}</div>
  `;

  list.append(el);
}

// ---------- chapter tabs track the scroll; devices reveal on arrival ----------
const tabs = new Map(
  [...document.querySelectorAll('.chapters a')].map((a) => [a.hash.slice(1), a])
);

const setActive = (id) => {
  tabs.forEach((a, key) => a.classList.toggle('active', key === id));
};

const chapters = document.querySelectorAll('.chapter');
if ('IntersectionObserver' in window) {
  const tabbed = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) if (entry.isIntersecting) setActive(entry.target.id);
    },
    { threshold: 0.55 }
  );
  chapters.forEach((s) => tabbed.observe(s));

  // devices stay invisible until their chapter is reached
  const revealed = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          revealed.unobserve(entry.target);
        }
      }
    },
    { rootMargin: '0px 0px -20% 0px' }
  );
  document.querySelectorAll('.reveal').forEach((el) => revealed.observe(el));
} else {
  setActive('intro');
  document.querySelectorAll('.reveal').forEach((el) => el.classList.add('in'));
}

// ---------- the scroll cue retires after the first scroll ----------
const cue = document.querySelector('.scroll-cue');
if (cue) {
  const dismiss = () => {
    if (window.scrollY > 60) {
      cue.classList.add('gone');
      window.removeEventListener('scroll', dismiss);
    }
  };
  window.addEventListener('scroll', dismiss, { passive: true });
}
