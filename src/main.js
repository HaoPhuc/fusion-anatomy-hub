// Fusion Anatomy Hub: builds multi-device confinement atlas & live device showcase
// from devices.json, wires the interactive dissection scrubber & component specimen
// inspector, drives the 4-topology morphing magnetic field canvas, starts scroll
// scenes via Stage, and manages reveal & contrast-aware navigation.

import devicesData from '../devices.json';
import './dissect.js';
import './surface-darkroom.css';
import { initFluxSurface, setFluxTopology, TOPOLOGY_META } from './surface-flux.js';

initFluxSurface('smt');

function isExternalUrl(href) {
  return /^https?:\/\//i.test(href || '');
}

function monolithBtn(href, label, small = false) {
  const cls = small ? 'btn-monolith btn-sm' : 'btn-monolith';
  const ext = isExternalUrl(href) ? ' target="_blank" rel="noopener"' : '';
  return `<a class="${cls}" href="${href}"${ext}><span class="btn-roll"><span class="btn-t">${label}</span><span class="btn-t" aria-hidden="true">${label}</span></span></a>`;
}

const familyByTopo = new Map(
  (devicesData.families ?? []).filter((f) => f.topology).map((f) => [f.topology, f]),
);

const fieldBtns = [...document.querySelectorAll('.field-bar [data-topology]')];
const fieldReadout = document.getElementById('fieldReadout');
const heroStage = document.getElementById('heroStage');
const heroImg = document.getElementById('heroImg');
const heroCaption = document.getElementById('heroCaption');

function selectTopology(id) {
  if (!id || !TOPOLOGY_META?.[id]) return;
  setFluxTopology(id);
  fieldBtns.forEach((b) => b.setAttribute('aria-pressed', b.dataset.topology === id ? 'true' : 'false'));
  if (fieldReadout) fieldReadout.textContent = TOPOLOGY_META[id].readout;
  document.querySelectorAll('#atlasList .atlas-row[data-topology]').forEach((row) => {
    row.classList.toggle('is-field-active', row.dataset.topology === id);
  });

  const fam = familyByTopo.get(id);
  if (fam && heroImg && heroStage) {
    if (fam.hero) {
      if (heroImg.getAttribute('src') !== fam.hero) {
        heroImg.src = fam.hero;
      }
      heroImg.alt = fam.heroAlt || `${fam.deviceName} cutaway preview`;
      heroStage.classList.remove('is-pending');
    } else {
      heroStage.classList.add('is-pending');
    }
    if (heroCaption && fam.heroCaption) heroCaption.textContent = fam.heroCaption;
  }
}

fieldBtns.forEach((btn) => {
  btn.addEventListener('click', () => selectTopology(btn.dataset.topology));
});

const SPECIMENS = {
  tf: {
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
for (const family of devicesData.families ?? []) {
  const row = document.createElement('article');
  row.className = family.live ? 'atlas-row is-live reveal' : 'atlas-row reveal';
  if (family.topology) row.dataset.topology = family.topology;
  row.tabIndex = 0;
  const dot = family.live ? '<span class="status-dot" aria-hidden="true"></span>' : '';
  const action = family.live && family.href ? monolithBtn(family.href, family.actionLabel || 'Open 3D study', true) : '';
  row.innerHTML = `
    <p class="atlas-code">${family.code}</p>
    <div class="atlas-name">
      <h3>${family.name}</h3>
      <p class="atlas-kind">${family.deviceName}</p>
    </div>
    <p class="atlas-desc">${family.summary}</p>
    <div class="atlas-status">
      <p class="atlas-state">${dot}<span>${family.status}</span></p>
      ${action}
    </div>
  `;
  if (family.topology) {
    row.addEventListener('pointerenter', () => selectTopology(family.topology));
    row.addEventListener('focus', () => selectTopology(family.topology));
    row.addEventListener('click', (e) => {
      if (e.target.closest('a')) return;
      selectTopology(family.topology);
    });
  }
  atlasList?.append(row);
}
selectTopology('smt');

// ---------- Interactive Capabilities Scrubber & Specimen Inspector ----------
const primaryDevice = devicesData.devices[0];
const benchStates = primaryDevice?.views
  ? Object.values(primaryDevice.views)
  : [{ src: '/heroes/spm1-assembled.webp', label: 'Assembled', caption: '' }];

const benchImg = document.getElementById('benchImg');
const stateLabel = document.getElementById('stateLabel');
const benchCaption = document.getElementById('benchCaption');
const stateScrubber = document.getElementById('stateScrubber');
const benchTabs = [...document.querySelectorAll('[data-bench-idx]')];

function setBenchState(idx) {
  const item = benchStates[idx];
  if (!item) return;
  if (benchImg) {
    benchImg.src = item.src;
    benchImg.alt = `${primaryDevice.name} (${item.label})`;
  }
  if (stateLabel) stateLabel.textContent = item.label;
  if (benchCaption) benchCaption.textContent = item.caption;
  if (stateScrubber && Number(stateScrubber.value) !== idx) stateScrubber.value = String(idx);
  benchTabs.forEach((b, i) => b.setAttribute('aria-selected', i === idx ? 'true' : 'false'));
}

if (benchStates.length) {
  setBenchState(0);
  stateScrubber?.addEventListener('input', (e) => setBenchState(Number(e.target.value)));
  benchTabs.forEach((btn) => {
    btn.addEventListener('click', () => setBenchState(Number(btn.dataset.benchIdx)));
  });
}

const specTabs = [...document.querySelectorAll('[data-spec-id]')];
function setSpecimen(id) {
  const item = SPECIMENS[id];
  if (!item) return;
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
  if (device.topology) card.dataset.topology = device.topology;

  const specsHtml = (device.specs ?? [])
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`)
    .join('');

  const linksHtml = (device.links ?? [])
    .map((l) => {
      const ext = isExternalUrl(l.href) ? ' target="_blank" rel="noopener"' : '';
      return `<a class="link-plain" href="${l.href}"${ext}>${l.label}</a>`;
    })
    .join('');

  const viewTabsHtml = viewEntries
    .map((v, i) => `<button type="button" role="tab" aria-selected="${i === 0 ? 'true' : 'false'}" data-view-idx="${i}">${v.label}</button>`)
    .join('');

  const initialView = viewEntries[0] || { src: device.thumb, caption: device.thumbLabel ?? '' };

  card.innerHTML = `
    <figure class="device-stage-visual">
      <img src="${initialView.src}" alt="${device.name} (${initialView.label || 'hardware view'})" width="1100" height="1100" loading="lazy">
      <figcaption>${initialView.caption}</figcaption>
      ${viewEntries.length ? `<div class="device-view-tabs" role="tablist" aria-label="${device.name} views">${viewTabsHtml}</div>` : ''}
    </figure>
    <div class="device-stage-copy">
      <h3>${device.name}</h3>
      <p class="device-kind"><span class="status-dot" aria-hidden="true"></span><span>${device.kind} · Live</span></p>
      <p class="device-desc">${device.description}</p>
      ${specsHtml ? `<dl class="device-specs">${specsHtml}</dl>` : ''}
      <div class="device-actions">
        ${monolithBtn(href, `Open ${device.name}`)}
        ${linksHtml}
      </div>
    </div>
  `;

  if (device.topology) {
    card.addEventListener('pointerenter', () => selectTopology(device.topology));
    card.addEventListener('focusin', () => selectTopology(device.topology));
  }

  if (viewEntries.length) {
    const imgEl = card.querySelector('img');
    const capEl = card.querySelector('figcaption');
    const btns = [...card.querySelectorAll('[data-view-idx]')];
    btns.forEach((b) => {
      b.addEventListener('click', () => {
        const chosen = viewEntries[Number(b.dataset.viewIdx)];
        if (!chosen) return;
        imgEl.src = chosen.src;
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
