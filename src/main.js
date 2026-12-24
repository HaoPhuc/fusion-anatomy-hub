// Fusion Anatomy Hub: builds multi-device confinement atlas & live device showcase
// from devices.json, wires the hero machine switcher with its morphing magnetic field
// and per-machine accent, the component close-ups, scroll scenes via Stage, and
// reveal & contrast-aware navigation.

import devicesData from '../devices.json';
import './dissect.js';
import './surface-darkroom.css';
import './lawson.css';
import { renderLawson } from './lawson.js';
import { initFluxSurface, setFluxTopology } from './surface-flux.js';

const families = devicesData.families ?? [];
const familyById = new Map(families.map((f) => [f.id, f]));
const featured = families.find((f) => f.featured) ?? families[0];
const DEFAULT_ACCENT = '#f2f1ee';
const accentOf = (id) => familyById.get(id)?.accent ?? DEFAULT_ACCENT;

initFluxSurface(document.getElementById('heroField'), featured?.field, accentOf(featured?.id));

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

// Tall, long and ordinary machines are framed differently in the stylesheet.
function frameHero(fam) {
  overview.dataset.machine = fam.id;
  overview.dataset.frame = fam.aspect < 1.1 ? 'tall' : fam.aspect > 1.6 ? 'long' : 'even';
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
  frameHero(fam);
  heroStage.classList.remove('is-swapping');
}

const heroOpen = document.getElementById('heroOpen');

function selectMachine(id, swapImage = true) {
  const fam = familyById.get(id);
  if (!fam) return;
  document.documentElement.style.setProperty('--accent', accentOf(id));
  setFluxTopology(fam.field, accentOf(id));
  heroSwitch?.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.machine === id)));
  if (fieldReadout) fieldReadout.innerHTML = (fam.fieldTag ?? '').replace(/_(\w)/g, '<sub>$1</sub>');
  if (heroOpen) {
    heroOpen.textContent = `Open ${noBreak(fam.shortName)}`;
    heroOpen.href = fam.href;
    heroOpen.target = isExternalUrl(fam.href) ? '_blank' : '';
    heroOpen.rel = isExternalUrl(fam.href) ? 'noopener' : '';
  }
  if (swapImage && fam.hero && heroImg) showHeroImage(fam);
}

for (const fam of families) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.dataset.machine = fam.id;
  btn.style.setProperty('--accent', accentOf(fam.id));
  btn.innerHTML = `
    <span class="switch-pic"><img src="${fam.heroThumb ?? fam.hero}" alt=""></span>
    <span class="switch-name">${noBreak(fam.shortName)}</span>`;
  btn.addEventListener('click', () => {
    selectMachine(fam.id);
    btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });
  heroSwitch?.append(btn);
}
if (featured) {
  frameHero(featured);
  selectMachine(featured.id, heroImg?.getAttribute('src') !== featured.hero);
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

// ---------- Atlas: machines grouped by how they hold a plasma (#atlas) ----------
const atlasList = document.getElementById('atlasList');
for (const group of devicesData.groups) {
  const members = families.filter((f) => f.group === group.id);
  const section = document.createElement('section');
  section.className = 'atlas-group';
  section.innerHTML = `<div class="group-head"><h3>${group.name}</h3><p>${group.note}</p></div><div class="group-panels" data-count="${members.length}"></div>`;
  const panels = section.querySelector('.group-panels');
  for (const family of members) {
    const panel = document.createElement('article');
    panel.className = 'atlas-panel';
    panel.dataset.machine = family.id;
    panel.style.setProperty('--accent', accentOf(family.id));
    const [figure, figureLabel] = family.keyFigure ?? [];
    const ext = isExternalUrl(family.href) ? ' target="_blank" rel="noopener"' : '';
    const name = noBreak(family.deviceName);
    const open = family.live && family.href;
    panel.innerHTML = `
      <div class="panel-pic"><img src="${family.heroSmall ?? family.hero}" alt="${family.heroAlt ?? family.deviceName}" loading="lazy"></div>
      <div class="panel-foot">
        <div class="panel-name">
          <h4>${open ? `<a href="${family.href}"${ext}>${name}</a>` : name}</h4>
          <p>${family.name}</p>
        </div>
        ${figure ? `<p class="panel-figure"><strong>${figure}</strong> <span>${figureLabel}</span></p>` : ''}
        ${open ? '<span class="panel-open" aria-hidden="true">Open 3D study</span>' : `<p class="panel-status">${family.status ?? ''}</p>`}
      </div>`;
    panels.append(panel);
  }
  atlasList?.append(section);
}

// ---------- Lawson chart as an index (#chart) ----------
renderLawson(document.getElementById('lawsonChart'), document.getElementById('lawsonMissing'), families, (id) => showDevice(id, true));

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

// ---------- Live devices: a picker and one detail view (#devices) ----------
const showcase = document.getElementById('deviceShowcase');
const picker = document.getElementById('devicePicker');
const devicesById = new Map(devicesData.devices.map((d) => [d.id, d]));

function showDevice(id, scroll = false) {
  const device = devicesById.get(id);
  if (!device || !showcase) return;
  const href = device.url || `/devices/${device.id}/${device.entry ?? 'index.html'}`;
  const views = Object.entries(device.views ?? {}).map(([key, v]) => ({ key, ...v }));
  // The atlas already shows each machine closed or cut away, so open on the exploded view.
  const first = views.find((v) => v.key === 'exploded') ?? views[0] ?? { src: device.thumb, label: 'Machine', caption: device.thumbLabel ?? '' };
  const specs = (device.specs ?? []).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  const links = (device.links ?? [])
    .map((l) => `<a class="link-plain" href="${l.href}"${isExternalUrl(l.href) ? ' target="_blank" rel="noopener"' : ''}>${l.label}</a>`)
    .join('');

  showcase.style.setProperty('--accent', accentOf(id));
  showcase.innerHTML = `
    <article class="device-stage-card">
      <figure class="device-stage-visual">
        <img width="1100" height="825">
        <figcaption></figcaption>
        <div class="device-view-tabs" role="group" aria-label="${device.name} views">
          ${views.map((v, i) => `<button type="button" data-view="${i}">${v.label}</button>`).join('')}
        </div>
      </figure>
      <div class="device-stage-copy">
        <h3 tabindex="-1">${noBreak(device.name)}</h3>
        <p class="device-kind">${device.kind}</p>
        <p class="device-desc">${device.description}</p>
        <dl class="device-specs">${specs}</dl>
        <div class="device-actions">${monolithBtn(href, `Open ${noBreak(familyById.get(id)?.shortName ?? device.name)}`)}${links}</div>
      </div>
    </article>`;

  const img = showcase.querySelector('img');
  const buttons = [...showcase.querySelectorAll('[data-view]')];
  const setView = (view) => {
    img.src = view.src;
    img.alt = `${device.name} (${view.label})`;
    img.classList.toggle('is-whole', view.fit === 'whole');
    showcase.querySelector('figcaption').textContent = view.caption;
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(views[Number(b.dataset.view)] === view)));
  };
  setView(first);
  buttons.forEach((b) => b.addEventListener('click', () => setView(views[Number(b.dataset.view)])));
  picker?.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.machine === id)));
  if (scroll) {
    document.getElementById('devices').scrollIntoView();
    showcase.querySelector('h3').focus({ preventScroll: true });
  }
}

for (const fam of families) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.dataset.machine = fam.id;
  btn.style.setProperty('--accent', accentOf(fam.id));
  btn.textContent = noBreak(fam.shortName);
  btn.addEventListener('click', () => showDevice(fam.id));
  picker?.append(btn);
}
showDevice(featured?.id);

// Links such as /#spm1 open that machine's details.
const openFromHash = () => {
  const id = location.hash.slice(1);
  if (devicesById.has(id)) showDevice(id, true);
};
window.addEventListener('hashchange', openFromHash);
window.addEventListener('load', openFromHash);

// Footer lists follow the registry.
const listLinks = (el, items) => {
  if (el) el.innerHTML = items.map(([href, label]) => `<li><a href="${href}"${isExternalUrl(href) ? ' target="_blank" rel="noopener"' : ''}>${label}</a></li>`).join('');
};
listLinks(document.getElementById('footStudies'), families.map((f) => [f.href, noBreak(f.deviceName)]));
listLinks(document.getElementById('footRepos'), families.map((f) => [devicesById.get(f.id).repo, noBreak(f.shortName)]));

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
const sections = ['overview', 'atlas', 'chart', 'dissect', 'capabilities', 'devices', 'credits']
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
