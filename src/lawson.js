// Lawson chart as an index: ion temperature against triple product, both logarithmic.
// Points come from "lawson" in devices.json. Machines without a published value are
// listed below the chart and never plotted.

const T = [0.05, 100];
const N = [3e14, 1e23];
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const sup = (n) => String(n).replace(/\d/g, (d) => SUP[d]);

// Ignition line for deuterium and tritium, the same calculated curve as the GDT study.
const IGNITION = [[4.6, 3.64e22], [5, 1.64e22], [6, 7.55e21], [7, 5.26e21], [8, 4.24e21], [10, 3.35e21], [12, 3.04e21], [14, 2.95e21], [17, 3.04e21], [20, 3.28e21], [25, 3.9e21], [30, 4.74e21], [40, 7.03e21], [50, 1.02e22], [70, 1.94e22], [100, 4.22e22]];

function format(n) {
  const e = Math.floor(Math.log10(n));
  return `${(n / 10 ** e).toFixed(1)} × 10${sup(e)}`;
}

function draw(host, families, onPick) {
  const narrow = host.clientWidth < 700;
  const W = narrow ? 390 : 1200;
  const H = narrow ? 470 : 600;
  const m = narrow ? { l: 40, r: 12, t: 34, b: 52 } : { l: 78, r: 24, t: 20, b: 58 };
  const x = (t) => m.l + ((Math.log10(t) - Math.log10(T[0])) / Math.log10(T[1] / T[0])) * (W - m.l - m.r);
  const y = (n) => H - m.b - ((Math.log10(n) - Math.log10(N[0])) / Math.log10(N[1] / N[0])) * (H - m.t - m.b);

  let grid = '';
  for (let e = 15; e <= 23; e += 1) {
    const label = narrow && e % 2 === 0 ? '' : `<text x="${m.l - 9}" y="${y(10 ** e) + 5}" text-anchor="end">10${sup(e)}</text>`;
    grid += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(10 ** e)}" y2="${y(10 ** e)}"/>${label}`;
  }
  for (const t of [0.1, 1, 10, 100]) {
    grid += `<line y1="${m.t}" y2="${H - m.b}" x1="${x(t)}" x2="${x(t)}"/><text x="${x(t)}" y="${H - m.b + 21}" text-anchor="${t === 100 ? 'end' : 'middle'}">${t}</text>`;
  }
  const curve = IGNITION.map(([t, n], i) => `${i ? 'L' : 'M'}${x(t).toFixed(1)} ${y(n).toFixed(1)}`).join('');

  const points = families.filter((f) => f.lawson).map((f) => {
    const { t, n, year, projected, pulsed } = f.lawson;
    const px = x(t);
    const py = y(n);
    const shape = pulsed ? `<rect x="-7" y="-7" width="14" height="14" transform="rotate(45)"/>` : '<circle r="8"/>';
    const left = f.lawson.label === 'left';
    const when = projected ? 'projected, not achieved' : year;
    return `<a href="#${f.id}" data-machine="${f.id}" class="${projected ? 'is-projected' : ''}" style="--accent:${f.accent}" transform="translate(${px.toFixed(1)} ${py.toFixed(1)})" aria-label="${f.deviceName}, ${when}: ${t} keV, triple product ${format(n)}">
      <title>${f.deviceName}, ${when}
${t} keV, ${format(n)} keV s m⁻³</title>
      <circle class="hit" r="22"/>${shape}
      <text x="${left ? -14 : 14}" y="5" text-anchor="${left ? 'end' : 'start'}">${f.shortName}${narrow ? '' : `<tspan class="when" dx="6">${projected ? 'projected' : year}</tspan>`}</text></a>`;
  }).join('');

  host.innerHTML = `<svg class="lawson" viewBox="0 0 ${W} ${H}" role="group" aria-label="Lawson chart: triple product against ion temperature">
    <g class="grid">${grid}
      <text class="axis" x="${W - m.r}" y="${H - 8}" text-anchor="end">Ion temperature (keV)</text>
      <text class="axis" ${narrow ? 'x="0" y="14"' : `transform="translate(16 ${m.t}) rotate(-90)" text-anchor="end"`}>Triple product (keV s m⁻³)</text>
    </g>
    <path class="ignition" d="${curve}"/>
    <text class="ignition-label" x="${x(narrow ? 11 : 13)}" y="${y(narrow ? 5e22 : 4e22)}" text-anchor="middle">${narrow ? 'Ignition' : 'Deuterium-tritium ignition'}</text>
    ${points}</svg>`;
  host.querySelectorAll('a').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    onPick(a.dataset.machine);
  }));
}

export function renderLawson(host, notes, families, onPick) {
  if (!host) return;
  let narrow = null;
  new ResizeObserver(() => {
    const now = host.clientWidth < 700;
    if (now === narrow) return;
    narrow = now;
    draw(host, families, onPick);
  }).observe(host);

  const missing = families.filter((f) => !f.lawson).map((f) => f.deviceName.replaceAll('-', '\u2011'));
  notes.innerHTML = `
    <p><strong>Not on the chart:</strong> ${missing.slice(0, -1).join(', ')} and ${missing.at(-1)}. We have no published triple product for them, so we do not guess one.</p>
    <p>Diamonds mark pulsed squeezes that last nanoseconds, so compare them with the round points with care. Several older values rest on estimates, which each study explains.</p>
    <p>Values: Wurzel and Hsu, <a href="https://arxiv.org/abs/2505.03834" target="_blank" rel="noopener">2025</a> and <a href="https://arxiv.org/abs/2105.10954" target="_blank" rel="noopener">2021</a>. The ignition line is our own calculation.</p>`;
}
