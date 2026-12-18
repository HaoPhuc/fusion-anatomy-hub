// Fusion Anatomy Hub: builds device showcase & upcoming directory from devices.json,
// wires the interactive dissection scrubber & component specimen inspector, starts
// scroll scenes via Stage, and manages reveal & contrast-aware navigation.

import devicesData from '../devices.json';
import './dissect.js';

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
    summary: 'Single-use oxygen-free high-conductivity copper rings compressed between opposing ConFlat knife edges for an all-metal UHV seal.',
    rows: [
      ['Vessel flange', 'DN160CF · 20 bolts'],
      ['Leak tested to', '10⁻⁹ mbar (UHV)'],
      ['Tightening order', 'ASME PCC-1 star sequence'],
      ['Torque / grade', 'Awaiting owner data'],
    ],
    source: 'Reference joints S6 & S9 (Wikipedia · MBE · joints.js)',
  },
  pump: {
    name: 'Rotary vane pump',
    summary: 'Roughing pump seated on the lower stand frame, connected to the right lateral port via a flexible stainless bellows line.',
    rows: [
      ['Line coupling', 'KF40 quick-clamp'],
      ['O-ring size', 'AS568-326 (KF40)'],
      ['Gauge flange', 'KF16 (AS568-314)'],
      ['Working gas', 'Nitrogen (N₂) or Helium'],
    ],
    source: 'Published in S4 & S6 (webinar 2025 · vacuum flange notes)',
  },
};

// ---------- Hero masked-line load entrance ----------
const hero = document.getElementById('overview');
const title = document.getElementById('heroTitle');
requestAnimationFrame(() => {
  requestAnimationFrame(() => {
    title?.classList.add('in');
    hero?.classList.add('in');
  });
});

// Scroll cue fade once visitor scrolls.
const scrollNote = document.getElementById('scrollNote');
if (scrollNote) {
  const onScroll = () => {
    if (window.scrollY > 56) {
      scrollNote.classList.add('gone');
      window.removeEventListener('scroll', onScroll);
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
}

// ---------- Interactive Hardware Scrubber & Specimen Inspector ----------
const primaryDevice = devicesData.devices[0];
const benchStates = primaryDevice?.views ? Object.values(primaryDevice.views) : [];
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

// ---------- Device Showcase from devices.json ----------
const showcase = document.getElementById('deviceShowcase');
for (const device of devicesData.devices) {
  const entry = device.entry ?? 'index.html';
  const href = `/devices/${device.id}/${entry}`;
  const views = device.views ? Object.entries(device.views) : [];
  const viewEntries = views.map(([key, v], i) => ({ key, ...v, idx: i }));

  const card = document.createElement('article');
  card.className = 'device-stage-card reveal';
  card.id = device.id;

  const specsHtml = (device.specs ?? [])
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`)
    .join('');

  const linksHtml = (device.links ?? [])
    .map((l) => `<a class="link-plain" href="${l.href}">${l.label}</a>`)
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
      <p class="device-kind">${device.kind}</p>
      <p class="device-desc">${device.description}</p>
      ${specsHtml ? `<dl class="device-specs">${specsHtml}</dl>` : ''}
      <div class="device-actions">
        <a class="btn-primary" href="${href}">Open ${device.name} anatomy</a>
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
        imgEl.alt = `${device.name} (${chosen.label})`;
        capEl.textContent = chosen.caption;
        btns.forEach((x) => x.setAttribute('aria-selected', x === b ? 'true' : 'false'));
      });
    });
  }

  showcase?.append(card);
}

// ---------- Upcoming Devices List ----------
const upcomingList = document.getElementById('upcomingList');
for (const item of devicesData.upcoming ?? []) {
  const el = document.createElement('article');
  el.className = 'upcoming-item';
  el.innerHTML = `
    <h3>${item.name}</h3>
    <p class="upcoming-kind">${item.kind} · ${item.status}</p>
    <p>${item.note}</p>
  `;
  upcomingList?.append(el);
}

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
const sections = ['overview', 'dissect', 'capabilities', 'devices', 'credits']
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
  const upcomingSec = document.getElementById('upcoming');
  if (upcomingSec && y >= upcomingSec.offsetTop && y < upcomingSec.offsetTop + upcomingSec.offsetHeight) {
    onLight = true;
    currentId = 'devices';
  }
  topbar?.classList.toggle('on-light', onLight);
  navLinks.forEach((a) => a.classList.toggle('active', a.hash === `#${currentId}`));
}
syncHeaderOnScroll();
window.addEventListener('scroll', syncHeaderOnScroll, { passive: true });
window.addEventListener('resize', syncHeaderOnScroll, { passive: true });
