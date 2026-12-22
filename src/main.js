// Fusion Anatomy Hub: builds multi-device confinement atlas & live device showcase
// from devices.json, wires the hero machine switcher with its morphing magnetic field
// and per-machine accent, the component close-ups, scroll scenes via Stage, and
// reveal & contrast-aware navigation.

import devicesData from '../devices.json';
import './dissect.js';
import './surface-darkroom.css';
import { initFluxSurface, setFluxTopology, TOPOLOGY_META } from './surface-flux.js';

const families = devicesData.families ?? [];
const familyByTopo = new Map(families.filter((f) => f.topology).map((f) => [f.topology, f]));
const featured = families.find((f) => f.featured && f.topology) ?? families.find((f) => f.topology);
const DEFAULT_ACCENT = '#f2f1ee';
const accentOf = (topology) => familyByTopo.get(topology)?.accent ?? DEFAULT_ACCENT;

initFluxSurface(document.getElementById('heroField'), featured?.topology, accentOf(featured?.topology));

function isExternalUrl(href) {
  return /^https?:\/\//i.test(href || '');
}

// Keep names such as "7-X" on one line.
const noBreak = (name) => name.replaceAll('-', '\u2011');

function monolithBtn(href, label, small = false) {
  const cls = small ? 'btn-monolith btn-sm' : 'btn-monolith';
  const ext = isExternalUrl(href) ? ' target="_blank" rel="noopener"' : '';
  return `<a class="${cls}" href="${href}"${ext}><span class="btn-roll"><span class="btn-t">${label}</span><span class="btn-t" aria-hidden="true">${label}</span></span></a>`;
}

// ---------- Hero Machine Switcher ----------
const heroStage = document.getElementById('heroStage');
const heroImg = document.getElementById('heroImg');
const heroSwitch = document.getElementById('heroSwitch');
const fieldReadout = document.getElementById('fieldReadout');
const overview = document.getElementById('overview');
let heroRequest = 0;

function heroSrcset(fam) {
  return fam.heroSmall ? `${fam.heroSmall} 900w, ${fam.hero} 1800w` : '';
}

async function showHeroImage(fam) {
  const request = ++heroRequest;
  heroStage.classList.add('is-swapping');
  const next = new Image();
  next.sizes = heroImg.sizes;
  next.srcset = heroSrcset(fam);
  next.src = fam.hero;
  // A failed image still swaps, so the alt text names the right machine.
  await Promise.all([next.decode().catch(() => {}), new Promise((r) => setTimeout(r, 180))]);
  if (request !== heroRequest) return;
  heroImg.srcset = next.srcset;
  heroImg.src = fam.hero;
  heroImg.alt = fam.heroAlt || `${fam.deviceName} cutaway`;
  overview.dataset.machine = fam.topology;
  heroStage.classList.remove('is-swapping');
}

function selectTopology(id, swapImage = true) {
  const fam = familyByTopo.get(id);
  if (!fam) return;
  const accent = accentOf(id);
  document.documentElement.style.setProperty('--accent', accent);
  setFluxTopology(id, accent);
  heroSwitch?.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.topology === id)));
  if (fieldReadout) fieldReadout.innerHTML = TOPOLOGY_META[id]?.readout ?? fam.fieldTag ?? '';
  if (swapImage && fam.hero && heroImg) showHeroImage(fam);
}

for (const fam of families) {
  if (!fam.topology || !fam.hero) continue;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.dataset.topology = fam.topology;
  btn.style.setProperty('--accent', accentOf(fam.topology));
  btn.innerHTML = `
    <span class="switch-pic"><img src="${fam.heroThumb ?? fam.hero}" alt=""></span>
    <span class="switch-text"><span class="switch-name">${noBreak(fam.deviceName)}</span><span class="switch-kind">${fam.name}</span></span>`;
  btn.addEventListener('click', () => selectTopology(fam.topology));
  heroSwitch?.append(btn);
}
if (featured) {
  overview.dataset.machine = featured.topology;
  selectTopology(featured.topology, heroImg?.getAttribute('src') !== featured.hero);
}

const SPECIMENS = {
  tf: {
    img: '/heroes/part-tf.webp',
    alt: 'Eight copper toroidal field coils standing in a ring',
    name: 'Toroidal field coils',
    summary: 'Eight copper-wound D-profile magnets mounted around the four torus quarters to confine the plasma ring.',
    rows: [
      ['Count', '8 coils'],
      ['Turns per coil', '50 turns (6 mm cable)'],
      ['Field', '0.025 T CW · 0.1 T pulsed'],
      ['Continuous current', '40 A per coil'],
    ],
    source: 'Published in S1, S2 & S4 (minitmak.com · webinar 2025)',
  },
  viewport: {
    img: '/heroes/part-viewport.webp',
    alt: 'Viewport taken apart into bolts, flange, copper gasket and nuts',
    name: 'DN100CF Viewports',
    summary: 'Kodial borosilicate glass windows sealed into stainless ConFlat flanges for optical access, webcam tracking, and spectroscopy.',
    rows: [
      ['Clear view', '90.0 mm (DN100CF)'],
      ['Glass thickness', '6.0 mm Kodial glass'],
      ['Flange OD', '152.4 mm · 16 bolts'],
      ['Wrench / spanner', '13 mm (M8)'],
    ],
    source: 'Reference dimensions S9 & S10 (MBE · Kurt J. Lesker)',
  },
  gaskets: {
    img: '/heroes/part-gaskets.webp',
    alt: 'Single copper gasket ring from a vessel joint',
    name: 'OFHC Copper gaskets',
    summary: 'Oxygen-free high-conductivity copper seal rings crushed between knife-edges inside every ConFlat joint for ultra-high vacuum.',
    rows: [
      ['Joint standard', 'DN100CF knife-edge'],
      ['Material', 'OFHC copper'],
      ['Seal type', 'Single-use compression'],
      ['Leak rating', 'UHV metal-to-metal'],
    ],
    source: 'Reference standard ISO 3669 (S9 · S10)',
  },
  pump: {
    img: '/heroes/part-pump.webp',
    alt: 'Rotary vane pump with finned motor and inlet flange',
    name: 'Rotary vane pump',
    summary: 'Roughing pump mounted beneath the optical breadboard and connected via a corrugated stainless steel flex hose.',
    rows: [
      ['Target pressure', '10^-3 to 10^-2 mbar'],
      ['Working gases', 'N2 or He discharge'],
      ['Connection', 'Corrugated flex hose'],
      ['Mount', 'Lower instrument shelf'],
    ],
    source: 'Published in S1 & S4 (minitmak.com)',
  },
};

// ---------- Hero Masked Line Entrance ----------
const hero = document.getElementById('overview');
const heroTitle = document.getElementById('heroTitle');
requestAnimationFrame(() => {
  hero?.classList.add('in');
  heroTitle?.classList.add('in');
});

// ---------- Multi-Device Confinement Atlas (#atlas) ----------
const atlasList = document.getElementById('atlasList');
for (const family of families) {
  const panel = document.createElement('article');
  panel.className = 'atlas-panel';
  if (family.topology) panel.dataset.topology = family.topology;
  panel.style.setProperty('--accent', accentOf(family.topology));
  const [figure, figureLabel] = family.keyFigure ?? [];
  const srcset = family.hero ? heroSrcset(family) : '';
  panel.innerHTML = `
    ${family.hero ? `<div class="panel-pic"><img src="${family.hero}"${srcset ? ` srcset="${srcset}" sizes="(max-width: 960px) 92vw, 40vw"` : ''} alt="${family.heroAlt ?? family.deviceName}" loading="lazy"></div>` : ''}
    <div class="panel-foot">
      <div class="panel-name">
        <h3>${noBreak(family.deviceName)}</h3>
        <p>${family.name}</p>
      </div>
      ${figure ? `<p class="panel-figure"><strong>${figure}</strong><span>${figureLabel}</span></p>` : ''}
      ${family.live && family.href ? monolithBtn(family.href, family.actionLabel || 'Open 3D study', true) : `<p class="panel-status">${family.status ?? ''}</p>`}
    </div>
  `;
  atlasList?.append(panel);
}

// ---------- Component Close-ups & Numbers ----------
const specTabs = [...document.querySelectorAll('[data-spec-id]')];
function setSpecimen(id) {
  const item = SPECIMENS[id];
  if (!item) return;
  const img = document.getElementById('specImg');
  img.src = item.img;
  img.alt = item.alt;
  document.getElementById('specName').textContent = item.name;
  document.getElementById('specSummary').textContent = item.summary;
  document.getElementById('specSource').textContent = item.source;
  const rows = document.getElementById('specRows');
  rows.replaceChildren();
  for (const [label, val] of item.rows) {
    const div = document.createElement('div');
    const dt = document.createElement('dt');
    dt.textContent = label;
    const dd = document.createElement('dd');
    dd.textContent = val;
    div.append(dt, dd);
    rows.append(div);
  }
  specTabs.forEach((b) => b.setAttribute('aria-selected', b.dataset.specId === id ? 'true' : 'false'));
}

setSpecimen('tf');
specTabs.forEach((btn) => btn.addEventListener('click', () => setSpecimen(btn.dataset.specId)));

// ---------- Live Devices Showcase from devices.json ----------
const showcase = document.getElementById('deviceShowcase');
devicesData.devices.forEach((device, idx) => {
  const entry = device.entry ?? 'index.html';
  const href = device.url || `/devices/${device.id}/${entry}`;
  const views = device.views ? Object.entries(device.views) : [];
  const viewEntries = views.map(([key, v], i) => ({ key, ...v, idx: i }));

  const card = document.createElement('article');
  card.className = idx % 2 === 1 ? 'device-stage-card is-flip reveal' : 'device-stage-card reveal';
  card.id = device.id;
  card.style.setProperty('--accent', accentOf(device.topology));

  const specsHtml = (device.specs ?? [])
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`)
    .join('');

  const linksHtml = (device.links ?? [])
    .map((l) => {
      const ext = isExternalUrl(l.href) ? ' target="_blank" rel="noopener"' : '';
      return `<a class="link-plain" href="${l.href}"${ext}>${l.label}</a>`;
    })
    .join('');

  // The atlas already shows each machine closed or cut away, so open on the exploded view.
  const initialView = viewEntries.find((v) => v.key === 'exploded') || viewEntries[0] || { src: device.thumb, caption: device.thumbLabel ?? '' };

  const viewTabsHtml = viewEntries
    .map((v, i) => `<button type="button" role="tab" aria-selected="${v === initialView}" data-view-idx="${i}">${v.label}</button>`)
    .join('');

  card.innerHTML = `
    <figure class="device-stage-visual">
      <img class="${initialView.fit === 'whole' ? 'is-whole' : ''}" src="${initialView.src}" alt="${device.name} (${initialView.label || 'hardware view'})" width="1100" height="1100" loading="lazy">
      <figcaption>${initialView.caption}</figcaption>
      ${viewEntries.length ? `<div class="device-view-tabs" role="tablist" aria-label="${device.name} views">${viewTabsHtml}</div>` : ''}
    </figure>
    <div class="device-stage-copy">
      <h3>${device.name}</h3>
      <p class="device-kind">${device.kind}</p>
      <p class="device-desc">${device.description}</p>
      ${specsHtml ? `<dl class="device-specs">${specsHtml}</dl>` : ''}
      <div class="device-actions">
        ${monolithBtn(href, `Open ${device.name}`)}
        ${linksHtml}
      </div>
    </div>
  `;

  if (viewEntries.length) {
    const imgEl = card.querySelector('img');
    const capEl = card.querySelector('figcaption');
    const btns = [...card.querySelectorAll('[data-view-idx]')];
    btns.forEach((b) => {
      b.addEventListener('click', () => {
        const chosen = viewEntries[Number(b.dataset.viewIdx)];
        if (!chosen) return;
        imgEl.src = chosen.src;
        imgEl.classList.toggle('is-whole', chosen.fit === 'whole');
        imgEl.alt = `${device.name} (${chosen.label})`;
        capEl.textContent = chosen.caption;
        btns.forEach((x) => x.setAttribute('aria-selected', x === b ? 'true' : 'false'));
      });
    });
  }

  showcase?.append(card);
});

// ---------- Scroll Scenes, Reveals & Contrast-Aware Topbar ----------
if (window.Stage) {
  window.Stage.smooth({ lerp: 0.12 });
  window.Stage.init();
}

const revealEls = [...document.querySelectorAll('.reveal')];
if ('IntersectionObserver' in window) {
  const obs = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          obs.unobserve(entry.target);
        }
      }
    },
    { rootMargin: '0px 0px -12% 0px', threshold: 0.05 },
  );
  revealEls.forEach((el) => obs.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add('in'));
}

// Flip topbar ground over light sections and highlight active chapter link.
const topbar = document.getElementById('topbar');
const navLinks = [...document.querySelectorAll('.nav-links a')];
const sections = ['overview', 'atlas', 'dissect', 'capabilities', 'devices', 'credits']
  .map((id) => document.getElementById(id))
  .filter(Boolean);

function syncHeaderOnScroll() {
  const y = window.scrollY + 54;
  let onLight = false;
  let currentId = sections[0]?.id || 'overview';
  for (const sec of sections) {
    const top = sec.offsetTop;
    const bot = top + sec.offsetHeight;
    if (y >= top && y < bot) {
      currentId = sec.id;
      onLight = sec.classList.contains('band-light') || sec.classList.contains('band-stone');
    }
  }
  topbar?.classList.toggle('on-light', onLight);
  navLinks.forEach((a) => a.classList.toggle('active', a.hash === `#${currentId}`));
}
syncHeaderOnScroll();
window.addEventListener('scroll', syncHeaderOnScroll, { passive: true });
window.addEventListener('resize', syncHeaderOnScroll, { passive: true });
