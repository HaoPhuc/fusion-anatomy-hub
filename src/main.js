// Builds the directory: one full-screen scene per device (the machine, its
// render big and central, copy beside it) plus a "take it apart" scene for its
// parts, the chapter nav items, the split-letter headline, and the plasma
// stage. devices.json is the single source of truth.

import devices from '../devices.json';
import { mountPlasma } from './plasma.js';

document.documentElement.classList.add('js');

// ---------- device scenes, built before the plasma measures the page ----------

const scenes = document.getElementById('machines');
const nav = document.querySelector('.chapters');
const moreLink = nav?.querySelector('a[href="#more"]');

// The plasma drifts behind each scene; one stage per chapter, filled in below.
const stages = [{ id: 'intro', x: 0.62, y: 0.5, scale: 1.0, alpha: 1 }];

for (const device of devices.devices) {
  const entry = device.entry ?? 'index.html';
  const href = `/devices/${device.id}/${entry}`;
  const links = (device.links ?? [])
    .map((link) => `<a class="device-link" href="${link.href}">${link.label}</a>`)
    .join('');

  // The machine scene: the words first in the DOM, the render big beside
  // them (placed at the left by the grid on wide screens).
  const hero = document.createElement('article');
  hero.className = 'chapter scene-machine';
  hero.id = device.id;
  hero.setAttribute('aria-label', device.name);

  const thumbLabel = device.thumbLabel ?? '';
  hero.innerHTML = `
    <div class="machine-grid">
      <div class="machine-copy reveal">
        <h2 class="device-name">${device.name}</h2>
        <p class="device-kind">${device.kind}</p>
        <p class="device-desc">${device.description}</p>
        <div class="device-actions">
          <a class="open" href="${href}">Open the ${device.name} anatomy</a>
          ${links}
        </div>
      </div>
      <figure class="machine-hero reveal">
        <img src="${device.thumb}" alt="Render of the ${device.name}'s ${thumbLabel.toLowerCase()}" width="512" height="512">
        <figcaption>${thumbLabel}</figcaption>
      </figure>
    </div>
  `;
  scenes.append(hero);
  stages.push({ id: device.id, x: 0.24, y: 0.56, scale: 0.6, alpha: 0.5 });

  // The parts scene: every rendered component, one fitted strip.
  if (device.gallery?.length) {
    const parts = document.createElement('article');
    parts.className = 'chapter scene-parts';
    parts.id = `${device.id}-parts`;
    parts.setAttribute('aria-label', `Take the ${device.name} apart`);
    parts.innerHTML = `
      <div class="parts-head reveal">
        <h2>Take the ${device.name} apart</h2>
        <p class="parts-sub">
          Every component rendered on its own — in the full anatomy you isolate
          each one, turn it, and read where its numbers come from.
        </p>
      </div>
      <div class="part-strip reveal">
        ${device.gallery
          .map(
            (part) => `
        <figure class="part">
          <img src="/devices/${device.id}/thumbs/light/${part.file}.webp" alt="Render of the ${device.name}'s ${part.label.toLowerCase()}" width="512" height="512" loading="lazy">
          <figcaption>${part.label}</figcaption>
        </figure>`
          )
          .join('')}
      </div>
    `;
    scenes.append(parts);
    stages.push({ id: parts.id, x: 0.74, y: 0.28, scale: 0.55, alpha: 0.3 });

    // Nav: the machine by name, its parts scene after it.
    if (nav) {
      const shortName = device.name.replace(/^\S+\s+/, '');
      const manyDevices = devices.devices.length > 1;
      const partsLabel = manyDevices ? `${shortName} parts` : 'Take it apart';
      moreLink?.before(
        el(`<a href="#${device.id}" data-chapter="${device.id}">${device.name}</a>`),
        el(`<a href="#${parts.id}" data-chapter="${parts.id}">${partsLabel}</a>`)
      );
    }
  }
}

function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstChild;
}

stages.push({ id: 'more', x: 0.72, y: 0.3, scale: 0.7, alpha: 0.28 });

// ---------- plasma: one stage per chapter ----------

mountPlasma(document.getElementById('plasma'), stages);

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

// ---------- chapter tabs track the scroll; scenes reveal on arrival ----------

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

  // scenes stay invisible until they are reached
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
  document.querySelectorAll('.reveal').forEach((el2) => revealed.observe(el2));
} else {
  setActive('intro');
  document.querySelectorAll('.reveal').forEach((el2) => el2.classList.add('in'));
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
