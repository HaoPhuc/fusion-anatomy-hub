// Voice commands and grounded answers for the SPM1 anatomy page.
//
// This file is deliberately free of DOM and three.js code: it turns a spoken
// transcript into one validated action, or answers a question from the page's
// documentation (parts, sub-part sheets, glossary, joins, run steps, upgrades
// and vacuum joints). index.html performs the action with the same functions
// its buttons and keys use. Loaded as a classic script so file:// still works.
(function (root) {
  'use strict';

  // Spoken forms and common ASR transcriptions. Longest exact phrase wins.
  const ALIASES = {
    vessel: ['vessel quarters', 'vacuum vessel', 'vacuum chamber', 'torus chamber', 'chamber', 'vessel', 'quarters', 'elbows', 'elbow'],
    joints: ['joint flanges', 'conflat flanges', 'cf flanges', 'vessel flanges', 'vessel joints', 'vessel joint', 'flanges', 'flange'],
    gaskets: ['copper gaskets', 'copper gasket', 'gaskets', 'gasket', 'seals', 'seal'],
    lateral: ['lateral ports', 'side ports', 'lateral port', 'side port'],
    viewport: ['viewing ports', 'viewports', 'viewport', 'view ports', 'view port', 'windows', 'window'],
    diagPorts: ['top and bottom ports', 'diagnostic ports', 'diag ports', 'top ports', 'bottom ports'],
    tf: ['toroidal field coils', 'toroidal field coil', 'toroidal coils', 'toroidal coil', 'tf coils', 'tf coil', 'tf magnets', 'ring magnets'],
    pfInner: ['inner pf coils', 'inner poloidal field coils', 'poloidal field coils', 'poloidal coils', 'pf coils', 'pf coil', 'pf1', 'pf2'],
    satellite: ['satellite pf coils', 'satellite coils', 'satellite coil', 'outer pf coils', 'outer poloidal coils'],
    solenoid: ['central solenoid', 'solenoid'],
    former: ['central former', 'centre former', 'center former', 'former'],
    plasma: ['glow discharge plasma', 'glow discharge', 'plasma', 'glow'],
    electrode: ['discharge electrodes', 'electrodes', 'electrode', 'anode', 'anodes'],
    hv: ['hv supply and leads', 'high voltage supply', 'hv supply', 'high voltage leads', 'hv leads'],
    pumpPort: ['pump port', 'vacuum port'],
    hose: ['bellows pump line', 'pump line', 'bellows line', 'bellows', 'hose'],
    pump: ['rotary vane pump', 'vacuum pump', 'roughing pump', 'pump'],
    stack: ['gauge and gas stack', 'gas stack', 'gauge stack', 'stack'],
    gauge: ['vacuum gauge', 'pressure gauge', 'pirani gauge', 'convectron', 'gauge'],
    needle: ['gas inlet valve and line', 'gas inlet valve', 'needle valve', 'gas valve', 'inlet valve', 'leak valve'],
    laser: ['laser diagnostics window', 'laser window', 'laser port', 'laser'],
    probe: ['langmuir probe', 'probe'],
    camera: ['webcam', 'camera'],
    spectro: ['spectrometer and fibre', 'spectrometer and fiber', 'spectrometer', 'spectroscope', 'fibre', 'fiber'],
    table: ['optical table', 'breadboard', 'nexus breadboard', 'table'],
    posts: ['corner posts and clamps', 'corner posts', 'posts', 'clamps', 'post'],
    psu: ['coil power supplies', 'coil supplies', 'coil supply', 'power supplies', 'power supply', 'psu'],
    drawer: ['control drawer', 'controls drawer', 'drawer', 'plc'],
    estop: ['emergency stop', 'estop', 'red button', 'kill switch'],
  };

  // Short domain tokens that must never be discarded by a length filter.
  const SHORT_TERMS = new Set([
    'tf', 'pf', 'hv', 'cf', 'kf', 'n2', 'he', 'ev', 'dc', 'ac', 'rf', 'm6', 'm8', 'dn', 'od', 'id', 'kv', 'mt',
  ]);

  // Discriminator words that cannot be dropped when matching a multi-word alias.
  const DISCRIMINATORS = new Set([
    'tf', 'pf', 'hv', 'cf', 'kf', 'toroidal', 'poloidal', 'inner', 'satellite', 'outer',
    'central', 'optical', 'emergency', 'vacuum', 'pressure', 'laser', 'langmuir',
    'pump', 'gas', 'needle', 'inlet', 'lateral', 'diagnostic', 'top', 'bottom', 'power',
    'control', 'copper', 'joint', 'viewing', 'bellows', 'rotary', 'corner', 'discharge',
  ]);

  const STOP = new Set([
    'the', 'a', 'an', 'is', 'are', 'was', 'were', 'does', 'do', 'did', 'of', 'to', 'in', 'on', 'for',
    'and', 'or', 'me', 'please', 'this', 'that', 'it', 'its', 'what', 'why', 'how', 'when', 'where',
    'which', 'who', 'can', 'you', 'tell', 'about', 'with', 'from', 'into', 'there', 'more', 'used',
    'use', 'work', 'works', 'mean', 'means', 'have', 'has', 'any', 'some', 'much', 'many', 'doesnt',
  ]);

  // Common Web Speech ASR confusions for fusion & vacuum hardware terminology.
  const SPEECH_FIXES = [
    [/\b(?:lang\s*mere|langmire|lang\s*meyer|language)\s+probes?\b/g, 'langmuir probe'],
    [/\b(?:lang\s*mere|langmire|lang\s*meyer)\b/g, 'langmuir'],
    [/\b(?:toro\s*idol|troy\s*doll|toy\s*doll|terrible\s+field|torodial)\b/g, 'toroidal'],
    [/\b(?:polar\s*idol|pollo\s*idol|polodial)\b/g, 'poloidal'],
    [/\b(?:con\s*flat|com\s*flat)\b/g, 'conflat'],
    [/\bconflict\s+(flanges?|seals?|gaskets?)\b/g, 'conflat $1'],
    [/\b(?:piranha|pironi|pyrenees)\b/g, 'pirani'],
    [/\b(?:convection\s+gauge|convector|convect\s*ron)\b/g, 'convectron'],
    [/\b(?:sol\s*annoy|solar\s*node|solonoid)\b/g, 'solenoid'],
    [/\b(?:taco\s*mac|toke\s*a\s*mac|talk\s*a\s*mac)\b/g, 'tokamak'],
    [/\b(?:mini\s*mac|mini\s*max|mini\s*mack)\b/g, 'minimak'],
    [/\b(?:s\s*p\s*m\s*(?:1|one)|spm\s+one|sp\s*m1)\b/g, 'spm1'],
    [/\b(?:spectra\s*meter|spectro\s*meter)\b/g, 'spectrometer'],
    [/\b(?:tee\s*eff|t\s+f)\s+(coils?|calls?|coins?|magnets?)\b/g, 'tf coils'],
    [/\btf\s+(?:calls?|coins?)\b/g, 'tf coils'],
    [/\b(?:pee\s*eff|p\s+f)\s+(coils?|calls?|coins?)\b/g, 'pf coils'],
    [/\bpf\s+(?:calls?|coins?)\b/g, 'pf coils'],
    [/\b(?:p\s+f|pf)\s*(?:1|one)\b/g, 'pf1'],
    [/\b(?:p\s+f|pf)\s*(?:2|two|to)\b/g, 'pf2'],
    [/\b(?:h\s+v)\b/g, 'hv'],
    [/\b(?:c\s+f)\b/g, 'cf'],
    [/\b(?:k\s+f)\s*(16|40)\b/g, 'kf$1'],
    [/\bkf\s+(16|40)\b/g, 'kf$1'],
    [/\b(?:d\s+n|dn)\s*(40|63|100|160)(?:\s*cf)?\b/g, 'dn$1cf'],
    [/\b(?:u\s*h\s*v)\b/g, 'uhv'],
    [/\b(?:e\s+stop|e\s*-\s*stop)\b/g, 'estop'],
    [/\bo\s+rings?\b/g, 'oring'],
    [/\b(?:n\s*two|n\s+2|nitrogen)\b/g, 'n2'],
    [/\bhelium\b/g, 'he'],
    [/\b(?:e\s+v|electron\s*volts?)\b/g, 'ev'],
    [/\b(?:r\s+f)\b/g, 'rf'],
    [/\bm\s+(6|8)\b/g, 'm$1'],
    [/\bgray\s*scale\b/g, 'greyscale'],
    [/\bregowski\b/g, 'rogowski'],
    [/\bturbo\s+pump\b/g, 'turbopump'],
    [/\bbake\s+out\b/g, 'bakeout'],
  ];

  // Scientific/Latin words ending in -s that must not be stripped by singular().
  const KEEP_S = new Set([
    'torus', 'radius', 'nexus', 'status', 'focus', 'axis', 'basis', 'analysis', 'gas',
    'glass', 'cross', 'brass', 'mass', 'pass', 'lens', 'bellows', 'series', 'physics',
    'diagnostics', 'controls', 'thickness', 'stainless', 'process', 'access', 'press',
  ]);

  const LEMMAS = {
    gases: 'gas', lenses: 'lens', supplies: 'supply', batteries: 'battery',
    connected: 'connect', connecting: 'connect', connections: 'connect', connection: 'connect', connects: 'connect',
    attached: 'attach', attaching: 'attach', attaches: 'attach', attachment: 'attach',
    mounted: 'mount', mounting: 'mount', mounts: 'mount',
    bolted: 'bolt', bolting: 'bolt', bolts: 'bolt',
    welded: 'weld', welding: 'weld', welds: 'weld',
    pumping: 'pump', pumped: 'pump', pumps: 'pump',
    rotating: 'rotate', rotated: 'rotate', rotation: 'rotate', rotates: 'rotate',
    spinning: 'spin', spins: 'spin',
    glowing: 'glow', glows: 'glow',
    heating: 'heat', heated: 'heat', heats: 'heat',
    tightening: 'tighten', tightened: 'tighten',
    operating: 'operate', operation: 'operate',
    readings: 'read', reading: 'read', reads: 'read',
    measurements: 'measure', measured: 'measure', measuring: 'measure',
    weighs: 'weight', weighing: 'weight', heavy: 'weight',
    orings: 'oring',
  };

  function normalize(text) {
    let clean = String(text || '')
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[’']/g, '')
      .replace(/\bo-rings?\b/g, 'oring')
      .replace(/\be-stop\b/g, 'estop')
      .replace(/\bbake-out\b/g, 'bakeout')
      .replace(/[^a-z0-9]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    for (const [pattern, replacement] of SPEECH_FIXES) {
      clean = clean.replace(pattern, replacement);
    }
    return clean.replace(/\s+/g, ' ').trim();
  }

  function singular(word) {
    if (LEMMAS[word]) return LEMMAS[word];
    if (KEEP_S.has(word) || word.length <= 3) return word;
    if (word.length > 4 && word.endsWith('ies')) return `${word.slice(0, -3)}y`;
    if (word.endsWith('us') || word.endsWith('is') || word.endsWith('ss')) return word;
    if (word.length > 4 && /(?:ches|shes|xes|zes)$/.test(word)) return word.slice(0, -2);
    if (word.length > 3 && word.endsWith('s')) return word.slice(0, -1);
    return word;
  }

  function tokens(text) {
    return normalize(text)
      .split(' ')
      .filter((word) => word && !STOP.has(word))
      .map(singular)
      .filter((word) => (word.length > 2 || SHORT_TERMS.has(word) || /\d/.test(word)) && !STOP.has(word));
  }

  // Bounded Levenshtein distance for catching minor ASR spelling drift.
  function editDistance(a, b, maxDist) {
    if (a === b) return 0;
    const al = a.length, bl = b.length;
    if (Math.abs(al - bl) > maxDist) return maxDist + 1;
    let prev = new Array(bl + 1);
    let curr = new Array(bl + 1);
    for (let j = 0; j <= bl; j++) prev[j] = j;
    for (let i = 1; i <= al; i++) {
      curr[0] = i;
      let rowMin = curr[0];
      for (let j = 1; j <= bl; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
        if (curr[j] < rowMin) rowMin = curr[j];
      }
      if (rowMin > maxDist) return maxDist + 1;
      [prev, curr] = [curr, prev];
    }
    return prev[bl];
  }

  function fuzzyHas(spokenList, spokenSet, wantedWord) {
    if (spokenSet.has(wantedWord)) return 1;
    if (wantedWord.length < 5) return 0;
    const maxDist = wantedWord.length >= 8 ? 2 : 1;
    for (const s of spokenList) {
      if (s.length < 4 || s[0] !== wantedWord[0]) continue;
      if (editDistance(s, wantedWord, maxDist) <= maxDist) return 0.85;
    }
    return 0;
  }

  function namesFor(part) {
    const names = [part.name, ...(ALIASES[part.id] || [])];
    names.push(part.name.replace(/\([^)]*\)/g, ' '));
    return [...new Set(names.map(normalize).filter(Boolean))];
  }

  // Score one candidate name against the normalized transcript.
  // Exact phrase match is decisive; multi-word token overlap requires keeping
  // distinctive domain discriminators so "pf coils" never matches "tf coils".
  function nameScore(transcript, name) {
    if (!name) return 0;
    if (` ${transcript} `.includes(` ${name} `)) return 100 + name.length;
    const wanted = tokens(name);
    if (!wanted.length) return 0;
    const spokenList = tokens(transcript);
    const spokenSet = new Set(spokenList);
    let weight = 0;
    for (const word of wanted) {
      const m = fuzzyHas(spokenList, spokenSet, word);
      if (!m && wanted.length >= 2 && DISCRIMINATORS.has(word)) return 0;
      weight += m;
    }
    if (!weight) return 0;
    const ratio = weight / wanted.length;
    if (wanted.length === 2 && ratio < 0.85) return 0;
    if (wanted.length >= 3 && ratio < 0.65) return 0;
    return ratio * 80 + Math.min(12, name.length * 0.4);
  }

  function matchPart(transcript, parts) {
    // Strip "three quarter" so view requests do not accidentally match vessel quarters.
    const clean = normalize(transcript).replace(/\bthree\s+quarter(?:\s+view)?\b/g, ' ').replace(/\s+/g, ' ').trim();
    if (!clean) return null;
    let best = null;
    for (const part of parts || []) {
      const score = Math.max(...namesFor(part).map((name) => nameScore(clean, name)), 0);
      if (!best || score > best.score) best = { part, score };
    }
    return best && best.score >= 55 ? best.part : null;
  }

  const ORDINALS = {
    first: 0, '1st': 0, one: 0, '1': 0,
    second: 1, '2nd': 1, two: 1, '2': 1,
    third: 2, '3rd': 2, three: 2, '3': 2,
    fourth: 3, '4th': 3, four: 3, '4': 3,
    fifth: 4, '5th': 4, five: 4, '5': 4,
    sixth: 5, '6th': 5, six: 5, '6': 5,
    seventh: 6, '7th': 6, seven: 6, '7': 6,
    eighth: 7, '8th': 7, eight: 7, '8': 7,
  };

  // Pieces are named by where they sit ("Left viewport (webcam)",
  // "Front quarter, left-side coil"). Match exact labels, natural location
  // phrasing ("left window", "front left coil"), and ordinals ("first tf coil").
  function matchPiece(transcript, pieces, matchedPart) {
    const clean = normalize(transcript);
    if (!clean || !pieces?.length) return null;
    let best = null;
    const spokenList = tokens(clean);
    const spokenSet = new Set(spokenList);
    for (const piece of pieces) {
      const stripped = piece.label.replace(/\([^)]*\)/g, ' ');
      const forms = [normalize(piece.label), normalize(stripped)];
      let score = Math.max(...forms.map((form) => (` ${clean} `.includes(` ${form} `) ? 100 + form.length : 0)), 0);
      if (!score) {
        // Token-weighted piece matching when location/qualifier tokens + part match.
        const labelToks = tokens(stripped);
        if (labelToks.length >= 2) {
          const hits = labelToks.filter((w) => fuzzyHas(spokenList, spokenSet, w) > 0).length;
          const samePart = matchedPart && matchedPart.id === piece.part;
          if (hits === labelToks.length) score = 96 + labelToks.length;
          else if (samePart && hits >= Math.max(2, labelToks.length - 1)) score = 78 + hits * 4;
        }
      }
      if (!best || score > best.score) best = { piece, score };
    }
    if (best && best.score >= 82) return best.piece;
    // Ordinal selection within an explicitly named multi-piece part: "first tf coil", "coil 2".
    if (matchedPart) {
      const ofPart = pieces.filter((p) => p.part === matchedPart.id);
      if (ofPart.length > 1) {
        const ord = clean.match(/\b(first|second|third|fourth|fifth|sixth|seventh|eighth|1st|2nd|3rd|4th|5th|6th|7th|8th)\b/)
          || clean.match(/\b(?:coil|viewport|quarter|joint|gasket|port|post|electrode|piece)\s+(one|two|three|four|five|six|seven|eight|[1-8])\b/);
        if (ord) {
          const idx = ORDINALS[ord[1]];
          if (idx != null && idx < ofPart.length) return ofPart[idx];
        }
      }
    }
    return null;
  }

  const THEME_MAP = {
    blueprint: 'blueprint',
    hologram: 'dark', holo: 'dark', dark: 'dark',
    greyscale: 'greyscale',
    colour: 'lab', color: 'lab', light: 'lab',
    'fusion lab': 'lab', lab: 'lab',
  };

  const QUESTION = /^(what|why|how|when|where|who|which|explain|describe|define|tell me|can you explain|is there|are there|does|do|is|are|has|have)\b/;

  function parseCommand(rawTranscript, parts, pieces, contextId, lastTopicId = null) {
    const transcript = normalize(rawTranscript);
    if (!transcript) return { action: 'none', transcript };
    const has = (pattern) => pattern.test(transcript);

    // 1. Explicit voice control close and help before any part matching.
    if (has(/\b(stop listening|close voice|voice off|never mind|nevermind)\b/)
        || /^(please )?(stop|close|cancel)$/.test(transcript)) {
      return { action: 'close', transcript };
    }
    if (has(/\b(help|what can i say|voice commands|show commands|open help)\b/)
        || transcript === 'commands') {
      return { action: 'help', transcript };
    }

    const explicitPart = matchPart(transcript, parts);
    const piece = matchPiece(transcript, pieces, explicitPart);

    // 2. Questions first (avoiding negated imperatives like "do not explode it").
    const isNegatedCommand = /^(do not|dont|never)\b/.test(transcript);
    if (!isNegatedCommand && QUESTION.test(transcript)) {
      const qTarget = {
        partId: piece ? piece.part : explicitPart ? explicitPart.id : null,
        pieceLabel: piece ? piece.label : null,
      };
      return { action: 'question', question: rawTranscript, ...qTarget, transcript };
    }

    // 3. Negated commands do nothing safely.
    if (has(/\b(do not|dont|never)\b/) && !has(/\b(do not|dont|never) (worry|mind)\b/)) {
      return { action: 'cancelled', transcript };
    }

    // 4. Global scene, view and inspection controls before context-pronoun binding.
    if (has(/\b(stop exploding|unexplode)\b/)) {
      return { action: 'explode', on: false, transcript };
    }
    if (has(/\b(put it back together|put everything back|reassemble everything)\b/)) {
      return { action: 'reassemble', transcript };
    }
    if (has(/\b(explode|exploded view|take the machine apart|take it all apart)\b/)) {
      if (explicitPart && !has(/\b(machine|device|everything|all)\b/)) {
        return { action: 'apart', partId: piece ? piece.part : explicitPart.id, pieceLabel: piece ? piece.label : null, transcript };
      }
      return { action: 'explode', on: true, transcript };
    }
    if (has(/\b(assemble the machine|put the machine back together|machine back together)\b/)) {
      return { action: 'explode', on: false, transcript };
    }
    if (has(/\bcutaway\b/)) {
      return { action: 'cutaway', on: !has(/\b(off|remove|close|hide|disable)\b/), transcript };
    }
    if (has(/\bghost\b/)) {
      return { action: 'ghost', on: !has(/\b(off|remove|close|hide|disable)\b/), transcript };
    }
    if (has(/\b(labels|landmarks)\b/)) {
      return { action: 'labels', on: !has(/\b(off|remove|close|hide|disable)\b/), transcript };
    }
    if (has(/\b(unhide all|show all parts|show everything|unhide everything)\b/)) {
      return { action: 'unhideAll', transcript };
    }
    if (has(/\b(install reference|install tab|install sheets?|open install|close install|leave install|exit install)\b/)) {
      return { action: 'install', on: !has(/\b(close|leave|exit|off)\b/), transcript };
    }
    if (has(/\b(lawson chart|lawson tab)\b/)) {
      return { action: 'lawson', transcript };
    }
    if (has(/\b(run guide|how a run works)\b/)) {
      return { action: 'runGuide', transcript };
    }
    if (has(/\b(turn to see)\b/)) {
      return { action: 'turnToSee', transcript };
    }
    if (has(/\b(next step|step forward)\b/)) return { action: 'stepDisassembly', step: 1, transcript };
    if (has(/\b(previous step|prev step|step back)\b/)) return { action: 'stepDisassembly', step: -1, transcript };
    if (has(/\b(all steps|show all steps)\b/)) return { action: 'stepDisassembly', step: 0, transcript };
    if (has(/\b(spread more|more spread|spread wider|spread out|further apart)\b/)) return { action: 'spread', delta: 0.3, transcript };
    if (has(/\b(spread less|less spread|closer together|spread tighter)\b/)) return { action: 'spread', delta: -0.3, transcript };
    if (has(/\b(auto\s*rotate|start rotating|start spinning|keep rotating|keep spinning)\b/)) {
      return { action: 'autorotate', on: true, transcript };
    }
    if (has(/\b(stop rotating|stop spinning|pause rotation|stop rotation)\b/)) {
      return { action: 'autorotate', on: false, transcript };
    }
    if (has(/\b(theme|mode|style)\b/) || /^(blueprint|hologram|greyscale|fusion lab|colour|color)$/.test(transcript)) {
      for (const [label, id] of Object.entries(THEME_MAP)) {
        if (` ${transcript} `.includes(` ${label} `)) return { action: 'theme', theme: id, transcript };
      }
    }
    if (has(/\b(next piece|next one)\b/)) return { action: 'stepPiece', step: 1, transcript };
    if (has(/\b(previous piece|prev piece|last piece)\b/)) return { action: 'stepPiece', step: -1, transcript };
    if (has(/\b(all pieces|every piece|show all)\b/)) return { action: 'allPieces', transcript };
    if (has(/\b(open this joint|open the joint|open joint)\b/)) {
      const jointPart = explicitPart && (explicitPart.id === 'gaskets' || explicitPart.id === 'joints') ? explicitPart.id : null;
      return { action: 'joint', on: true, partId: jointPart, pieceLabel: jointPart && piece ? piece.label : null, transcript };
    }
    if (has(/\b(close the joint|close this joint|close joint)\b/)) {
      return { action: 'joint', on: false, transcript };
    }
    if (has(/\b(home|reset|overview|whole machine|whole device|start over)\b/) && !explicitPart && !piece) {
      return { action: 'home', transcript };
    }
    const pronoun = /\b(it|this|that|them|those)\b/.test(transcript);
    if (has(/\b(zoom in|closer)\b/) && !explicitPart && !piece && !pronoun) {
      return { action: 'zoom', factor: 1.35, transcript };
    }
    if (has(/\b(zoom out|further away|farther away)\b/) && !explicitPart && !piece && !pronoun) {
      return { action: 'zoom', factor: 1 / 1.35, transcript };
    }
    if (has(/\bpan\b/)) {
      const left = has(/\bleft\b/), right = has(/\bright\b/), up = has(/\bup\b/), down = has(/\bdown\b/);
      return { action: 'pan', dx: left ? 60 : right ? -60 : 0, dy: up ? 50 : down ? -50 : 0, transcript };
    }
    const view = transcript.match(/\b(?:look from|view from|show me the|show the|go to the)?\s*(front|back|left|right|top|above|below|bottom|underneath|three quarter|isometric)\s*(?:view|side)?\b/);
    if (view && !piece && !explicitPart
        && (has(/\b(look|view|side|from|three quarter|isometric)\b/)
            || /^(go to|show)( the)? (front|back|left|right|top|above|below|bottom|underneath)$/.test(transcript))) {
      const name = { above: 'top', below: 'bottom', underneath: 'bottom', 'three quarter': 'iso', isometric: 'iso' }[view[1]] || view[1];
      return { action: 'view', view: name, transcript };
    }
    if (has(/\b(rotate|turn|spin)\b/)) {
      const left = has(/\b(left|anticlockwise|counterclockwise)\b/);
      const up = has(/\bup\b/);
      const down = has(/\bdown\b/);
      return {
        action: 'rotate',
        dx: up || down ? 0 : left ? -48 : 48,
        dy: up ? -32 : down ? 32 : 0,
        transcript,
      };
    }
    if (has(/\b(done|back to the assembly|leave inspection|stop inspecting)\b/)) {
      return { action: 'done', transcript };
    }

    // 5. Contextual target resolution (strictly scoped to pronouns or bare part verbs).
    let part = explicitPart;
    const activeCtx = (pronoun && lastTopicId) ? lastTopicId : contextId;
    if (!part && !piece && activeCtx
        && (pronoun || /^(inspect|analyse|analyze|examine|detach|remove|isolate|hide|unhide|take apart|apart|disassemble|attach|put back|reassemble|focus)\b/.test(transcript))) {
      part = (parts || []).find((candidate) => candidate.id === activeCtx) || null;
    }
    const target = {
      partId: piece ? piece.part : part ? part.id : null,
      pieceLabel: piece ? piece.label : null,
    };

    if (part || piece) {
      if (has(/\b(take apart|apart|disassemble|break down|separate into)\b/)) {
        return { action: 'apart', ...target, transcript };
      }
      if (has(/\b(put back|attach|reassemble|put together|back together)\b/)) {
        return { action: 'attach', ...target, transcript };
      }
      if (has(/\b(unhide|show again|bring back)\b/)) return { action: 'unhide', ...target, transcript };
      if (has(/\bhide\b/)) return { action: 'hide', ...target, transcript };
      if (has(/\b(inspect|analyse|analyze|examine|detach|remove|isolate|look closely|open)\b/)) {
        return { action: 'inspect', ...target, transcript };
      }
      if (has(/\b(go to|focus|zoom to|zoom in on|centre on|center on)\b/)) {
        return { action: 'focus', ...target, transcript };
      }
      return { action: 'select', ...target, transcript };
    }
    if (has(/\b(back)\b/)) return { action: 'back', transcript };
    return { action: 'unknown', transcript };
  }

  // ---------- Full grounded knowledge index ----------
  // Supports either the full SPM1_DOCS object or a legacy PARTS array, plus
  // optional SPM1_JOINTS. Cached per docs/joints reference for fast lookup.
  const indexCache = new WeakMap();

  function buildIndex(docsOrParts, jointsList) {
    const isDocs = docsOrParts && !Array.isArray(docsOrParts) && Array.isArray(docsOrParts.PARTS);
    const parts = isDocs ? docsOrParts.PARTS : (docsOrParts || []);
    const byId = new Map(parts.map((p) => [p.id, p]));
    const chunks = [];

    const add = (chunk) => {
      const titleTokens = [...new Set(tokens(chunk.title))];
      const labelTokens = chunk.label ? [...new Set(tokens(chunk.label))] : [];
      const textTokens = [...new Set(tokens(chunk.text))];
      chunks.push({ ...chunk, titleTokens, labelTokens, textTokens });
    };

    // 1. Parts: count, purpose, practical notes, specs, pieces, connections.
    for (const part of parts) {
      if (part.count != null) {
        add({
          partId: part.id, partIds: [part.id], title: `${part.name} — count`,
          text: `There ${part.count === 1 ? 'is' : 'are'} ${part.count} × ${part.name} on the machine.`,
          sources: part.sources || [], kind: 'count',
        });
      }
      if (part.what) {
        add({
          partId: part.id, partIds: [part.id], title: part.name, text: part.what,
          sources: part.sources || [], kind: 'what',
        });
      }
      if (part.know) {
        add({
          partId: part.id, partIds: [part.id], title: `${part.name} — practical notes`, text: part.know,
          sources: part.sources || [], kind: 'know',
        });
      }
      for (const [label, value, source] of part.specs || []) {
        add({
          partId: part.id, partIds: [part.id], title: `${part.name} — ${label}`, label,
          text: `${label}: ${value}.`,
          sources: /^S\d+$/.test(source || '') ? [source] : [],
          kind: 'spec',
        });
      }
      for (const [pieceName, rows] of Object.entries(part.pieces || {})) {
        for (const [label, value, source] of rows || []) {
          add({
            partId: part.id, partIds: [part.id], title: `${part.name} — ${pieceName} — ${label}`,
            text: `${pieceName}, ${label}: ${value}.`,
            sources: /^S\d+$/.test(source || '') ? [source] : [],
            kind: 'piece',
          });
        }
      }
      const connected = (part.connects || []).map((id) => byId.get(id)?.name).filter(Boolean);
      if (connected.length) {
        add({
          partId: part.id, partIds: [part.id], title: `${part.name} — connections`,
          text: `${part.name}: connected to ${connected.join(', ')}.`,
          sources: part.sources || [], kind: 'connects',
        });
      }
    }

    if (isDocs) {
      // 2. JOINS: how connected pairs physically attach.
      for (const [a, b, sentence, tags] of docsOrParts.JOINS || []) {
        const pa = byId.get(a), pb = byId.get(b);
        if (!pa || !pb) continue;
        add({
          partId: a, partIds: [a, b],
          title: `${pa.name} and ${pb.name} — attachment`,
          text: sentence,
          sources: (tags || []).filter((t) => /^S\d+$/.test(t)),
          kind: 'join',
        });
      }

      // 3. SUBDOCS mapped to their owning parts via SUBMAP (bolts, spanners, O-rings, glass, bake-out).
      const subOwners = new Map();
      for (const [key, docId] of Object.entries(docsOrParts.SUBMAP || {})) {
        const [pId, subLabel] = key.split('|');
        if (!subOwners.has(docId)) subOwners.set(docId, { parts: new Set(), labels: new Set() });
        const entry = subOwners.get(docId);
        if (pId && pId !== '*') entry.parts.add(pId);
        if (subLabel) entry.labels.add(subLabel);
      }
      // Generic *|16 bolts / *|8 bolts / *|6 bolts apply to viewport/pumpPort/diagPorts/etc.
      const genericOwners = {
        'bolts-100': ['viewport', 'lateral', 'pumpPort'],
        'nuts-100': ['viewport', 'lateral', 'pumpPort'],
        'bolts-63': ['viewport', 'diagPorts', 'stack'],
        'nuts-63': ['viewport', 'diagPorts', 'stack'],
        'bolts-40': ['diagPorts', 'laser', 'electrode', 'probe', 'needle', 'stack'],
        'nuts-40': ['diagPorts', 'laser', 'electrode', 'probe', 'needle', 'stack'],
        weld: ['vessel', 'joints', 'lateral', 'diagPorts'],
      };
      for (const [docId, doc] of Object.entries(docsOrParts.SUBDOCS || {})) {
        const mapped = subOwners.get(docId);
        const ownerIds = [...new Set([...(mapped?.parts || []), ...(genericOwners[docId] || [])])];
        const primary = ownerIds[0] || null;
        const ownerNames = ownerIds.map((id) => byId.get(id)?.name).filter(Boolean).join(', ');
        const baseSources = (doc.sources || []).filter((s) => /^S\d+$/.test(s));
        if (doc.material && !/^not published/i.test(doc.material)) {
          add({
            partId: primary, partIds: ownerIds,
            title: `${doc.title} — material${ownerNames ? ` (${ownerNames})` : ''}`,
            text: `${doc.title} material: ${doc.material}.`,
            sources: baseSources, kind: 'subdoc',
          });
        }
        for (const [label, value, source] of doc.rows || []) {
          add({
            partId: primary, partIds: ownerIds,
            title: `${doc.title} — ${label}${ownerNames ? ` (${ownerNames})` : ''}`, label,
            text: `${doc.title}, ${label}: ${value}.`,
            sources: /^S\d+$/.test(source || '') ? [source] : baseSources,
            kind: 'subdoc',
          });
        }
        if (doc.note) {
          add({
            partId: primary, partIds: ownerIds,
            title: `${doc.title} — notes${ownerNames ? ` (${ownerNames})` : ''}`,
            text: `${doc.title}: ${doc.note}`,
            sources: baseSources, kind: 'subdoc-note',
          });
        }
      }

      // 4. GLOSSARY: definitions of vacuum, plasma and magnetics terms.
      for (const g of docsOrParts.GLOSSARY || []) {
        const bareTerm = g.term.replace(/\([^)]*\)/g, ' ');
        add({
          partId: null, partIds: [],
          title: `Glossary — ${g.term}`,
          text: `${g.term}: ${g.def}`,
          sources: g.src && /^S\d+$/.test(g.src) ? [g.src] : [],
          kind: 'glossary',
          termNorm: normalize(bareTerm),
        });
      }

      // 5. RUN: how an experimental run works.
      const runSteps = docsOrParts.RUN || [];
      if (runSteps.length) {
        add({
          partId: null, partIds: [],
          title: 'How a run works — steps and sequence',
          text: `A run follows four steps: ${runSteps.map((s, i) => `${i + 1}. ${s.title}`).join('; ')}.`,
          sources: ['S4'], kind: 'run',
        });
        for (const [i, step] of runSteps.entries()) {
          add({
            partId: step.parts?.[0] || null, partIds: step.parts || [],
            title: `How a run works — step ${i + 1}: ${step.title}`,
            text: `${step.title}: ${step.text}`,
            sources: (step.tags || []).filter((t) => /^S\d+$/.test(t)),
            kind: 'run',
          });
        }
      }

      // 6. NOT_DRAWN: upgrades, options and off-table equipment.
      for (const [item, status, source] of docsOrParts.NOT_DRAWN || []) {
        add({
          partId: null, partIds: [],
          title: `Listed, not drawn — ${item}`,
          text: `${item}: ${status} (listed in the sources, not drawn on the model).`,
          sources: source && /^S\d+$/.test(source) ? [source] : [],
          kind: 'upgrade',
        });
      }
    }

    // 7. Optional Install vacuum joints (joints.js).
    const joints = Array.isArray(jointsList) ? jointsList : (jointsList?.JOINTS || []);
    for (const j of joints) {
      const partIds = [...new Set((j.pieces || []).map((p) => p[0]))];
      const kitSummary = (j.kit || []).map((k) => `${k.qty} × ${k.doc}`).join(', ');
      add({
        partId: j.show?.[0] || partIds[0] || null, partIds,
        title: `Vacuum joint — ${j.name} (${j.size})`,
        text: `${j.name} (${j.size}, ${j.side}): ${j.ends.join(' to ')}. Kit: ${kitSummary}.`,
        sources: (j.tags || []).filter((t) => /^S\d+$/.test(t)),
        kind: 'joint',
      });
    }

    // Precompute IDF across all chunks.
    const df = new Map();
    for (const chunk of chunks) {
      const all = new Set([...chunk.titleTokens, ...chunk.textTokens]);
      for (const w of all) df.set(w, (df.get(w) || 0) + 1);
    }
    const idf = new Map();
    const N = chunks.length || 1;
    for (const [w, count] of df) idf.set(w, Math.log(1 + N / (count + 1)));
    return { parts, chunks, idf };
  }

  function getIndex(docsOrParts, jointsList) {
    if (!docsOrParts || typeof docsOrParts !== 'object') return buildIndex([], null);
    let byJoints = indexCache.get(docsOrParts);
    const jKey = jointsList || docsOrParts;
    if (byJoints && byJoints.has(jKey)) return byJoints.get(jKey);
    const built = buildIndex(docsOrParts, jointsList);
    if (!byJoints) { byJoints = new WeakMap(); indexCache.set(docsOrParts, byJoints); }
    byJoints.set(jKey, built);
    return built;
  }

  function chunksFor(docsOrParts, jointsList) {
    return getIndex(docsOrParts, jointsList).chunks;
  }

  const SYNONYMS = {
    strong: ['field', 'rating'], strength: ['field', 'rating'],
    hot: ['temperature'], heat: ['temperature'],
    big: ['size', 'radius', 'diameter', 'ring', 'tube'], large: ['size', 'radius', 'diameter'],
    dimension: ['size', 'radius', 'diameter', 'length', 'thickness'],
    made: ['material', 'former', 'steel', 'copper', 'glass'], material: ['former', 'steel', 'copper'],
    where: ['location', 'position', 'placement'],
    pressure: ['vacuum', 'mbar', 'torr'], voltage: ['drive', 'supply', '4', 'kv'],
    turns: ['winding'], weight: ['mass'], heavy: ['mass'],
    colour: ['glow', 'pink', 'violet', 'peach'], color: ['glow', 'pink', 'violet', 'peach'],
    safe: ['check', 'interlock', 'plc'], safety: ['check', 'interlock', 'plc'], careful: ['check'],
    wrench: ['spanner'], tool: ['spanner'], socket: ['spanner'],
    long: ['length'], thick: ['thickness'], wide: ['diameter', 'width'],
    step: ['run', 'sequence', 'order'], startup: ['run'], start: ['run'],
    upgrade: ['option', 'drawn'], optional: ['option', 'upgrade'],
    bake: ['bakeout'], glass: ['kodial', 'window', 'viewport'],
    seal: ['gasket', 'oring', 'knife'],
  };

  function answerQuestion(rawQuestion, docsOrParts, selectedId, jointsList = null) {
    const { parts, chunks, idf } = getIndex(docsOrParts, jointsList);
    const question = normalize(rawQuestion);
    const mentioned = matchPart(question, parts);
    const baseTokens = tokens(question);
    const wanted = new Set(baseTokens);

    // Check if the question names a specific glossary term or not-drawn upgrade directly.
    const glossaryMatch = chunks.find((c) => c.kind === 'glossary' && c.termNorm
      && (` ${question} `.includes(` ${c.termNorm} `) || baseTokens.includes(singular(c.termNorm))));
    const upgradeMatch = chunks.find((c) => c.kind === 'upgrade'
      && c.titleTokens.some((t) => t.length > 3 && !['listed', 'drawn', 'coil', 'pump', 'camera', 'control', 'supply', 'gas'].includes(t) && wanted.has(t)));

    const pointsAtSelection = /\b(it|this|that|they|them|those|more)\b/.test(question);
    const focusId = mentioned && !upgradeMatch ? mentioned.id : pointsAtSelection ? selectedId || null : null;

    const rawWords = new Set(question.split(' '));
    for (const word of [...wanted, ...rawWords]) {
      for (const extra of SYNONYMS[word] || []) wanted.add(singular(extra));
    }
    if (rawWords.has('connect') || rawWords.has('connected')) { wanted.add('connect'); }

    const asksDefinition = /\b(what is (?:a|an)\b|what does .+ mean|define\b|meaning of)\b/.test(question);
    const asksPurpose = /\b(what does|what is .* for|purpose|why)\b/.test(question)
      || /\bdo(es)?\b.*\bdo\b/.test(question);
    const asksConnection = /\b(connect|attach|joined|mounted|bolted to|linked)\b/.test(question);
    const asksRun = /\b(how does a run|how a run works|steps of a run|run work|run order|operate|startup)\b/.test(question);
    const asksUpgrade = /\b(does it have|is there an?|upgrade|option|turbopump|rogowski|magnetron|hall|hts)\b/.test(question);
    const asksPractical = /\b(safe|safety|check|careful|before|practical|notes?|colour|color|glow)\b/.test(question);

    // "How many <noun>" only targets part.count when counting the part itself,
    // NOT units/sub-parts ("how many eV", "how many bolts on a vessel joint", "how many turns").
    const countNoun = question.match(/\bhow many\s+([a-z0-9]+)/)?.[1];
    const NON_PART_COUNTS = new Set(['ev', 'bolt', 'bolts', 'nut', 'nuts', 'hole', 'holes', 'turn', 'turns', 'mm', 'cm', 'amp', 'amps', 'volt', 'volts', 'step', 'steps', 'pf']);
    const asksPartCount = /\bhow many\b/.test(question) && (!countNoun || !NON_PART_COUNTS.has(countNoun));
    const asksSubCount = /\bhow many\b/.test(question) && !!countNoun && NON_PART_COUNTS.has(countNoun);

    const wantedList = [...wanted];
    const spokenSet = new Set(wantedList);

    // Find a second mentioned part (for "how does X attach to Y" join queries).
    const mentionedIds = new Set();
    if (focusId) mentionedIds.add(focusId);
    for (const p of parts) {
      if (p.id === focusId) continue;
      if (namesFor(p).some((n) => nameScore(question, n) >= 85)) mentionedIds.add(p.id);
    }

    const ranked = chunks
      .map((chunk) => {
        let score = 0;
        let matched = 0;
        let shortMatches = 0;
        for (const word of wantedList) {
          const wIdf = idf.get(word) || 1.5;
          const isShort = SHORT_TERMS.has(word);
          const techBoost = isShort ? 2.2 : 1;
          const inLabel = chunk.labelTokens?.includes(word);
          const maxFuzzy = word.length >= 8 ? 2 : 1;
          const inTitle = chunk.titleTokens.some((t) => t === word
            || (word.length >= 5 && t.length >= 5 && t[0] === word[0] && editDistance(word, t, maxFuzzy) <= maxFuzzy));
          const inText = chunk.textTokens.some((t) => t === word);
          if (inLabel) { score += 4.5 * wIdf * techBoost; matched++; }
          if (inTitle) { score += 3.2 * wIdf * techBoost; if (!inLabel) matched++; }
          if (inText) { score += 1.4 * wIdf * techBoost; if (!inTitle && !inLabel) matched++; }
          if (isShort && (inLabel || inTitle || inText)) shortMatches++;
        }
        // Reward matching a higher fraction of the user's actual question tokens,
        // and strongly reward exact matches on short technical acronyms ("RF", "He", "N2", "eV").
        const baseHits = baseTokens.filter((w) => chunk.titleTokens.includes(w) || chunk.textTokens.includes(w) || chunk.labelTokens?.includes(w)).length;
        if (baseTokens.length >= 2 && baseHits > 0) {
          score *= 0.7 + 0.55 * (baseHits / baseTokens.length);
        }
        if (shortMatches > 0) score += shortMatches * 12;

        const onFocus = focusId && (chunk.partId === focusId || chunk.partIds?.includes(focusId));
        if (onFocus && !upgradeMatch) score += chunk.partId === focusId ? 9 : 5;

        // Intent-specific boosts (applied after lexical coverage scaling so explicit intents win cleanly).
        if (asksDefinition && chunk.kind === 'glossary' && chunk === glossaryMatch) { score += 55; matched = Math.max(matched, 1); }
        else if (glossaryMatch && chunk === glossaryMatch && !mentioned) score += 20;

        if (asksRun && chunk.kind === 'run') score += 22;
        if (upgradeMatch && chunk === upgradeMatch) { score += 34; matched = Math.max(matched, 1); }
        else if (asksUpgrade && chunk.kind === 'upgrade' && baseTokens.some((w) => w !== 'option' && w !== 'upgrade' && (chunk.titleTokens.includes(w) || chunk.textTokens.includes(w)))) score += 16;

        if (asksPurpose && chunk.kind === 'what' && chunk.partId === focusId) score += 14;
        if (asksPractical && chunk.kind === 'know' && chunk.partId === focusId) score += 12;

        if (asksConnection) {
          if (chunk.kind === 'join' && chunk.partIds.filter((id) => mentionedIds.has(id)).length >= 2) score += 52;
          else if (chunk.kind === 'join' && onFocus) score += 18;
          else if (chunk.kind === 'connects' && chunk.partId === focusId) score += 10;
        } else if (chunk.kind === 'connects') {
          score -= 10;
        }

        if (chunk.kind === 'count') {
          if (asksPartCount && chunk.partId === focusId) { score = Math.max(score + 55, 100); matched = Math.max(matched, 1); }
          else score -= 24;
        }
        if (asksSubCount && (chunk.kind === 'spec' || chunk.kind === 'subdoc')) {
          const singularCount = singular(countNoun);
          if (chunk.labelTokens?.includes(singularCount)) score += 20;
          else if (matched > 0) score += 8;
        }

        // Prefer primary specs/subdocs over generic notes when a specific property word matched.
        if ((chunk.kind === 'spec' || chunk.kind === 'subdoc') && matched >= 2) score += 4;
        if (chunk.kind === 'subdoc-note') score -= 1.5;

        return { chunk, score, matched };
      })
      .filter(({ score, matched }) => score > 0 && matched > 0)
      .sort((a, b) => b.score - a.score);

    if (!ranked.length || ranked[0].score < 4.5
        || (focusId && !upgradeMatch && !glossaryMatch && !asksRun
            && ranked[0].chunk.partId !== focusId
            && !ranked[0].chunk.partIds?.includes(focusId)
            && ranked[0].score < 14)) {
      return {
        answer: 'The material on this page does not cover that yet. Try naming a part, such as “what does the vacuum pump do?”',
        partId: focusId, sources: [], title: null,
      };
    }

    const best = ranked[0].chunk;
    let answer = best.text;
    const sources = new Set(best.sources);

    // Complementary 2-chunk synthesis for multi-metric spec queries (e.g. "dimensions of the vessel").
    if ((best.kind === 'spec' || best.kind === 'subdoc') && ranked.length > 1) {
      const second = ranked[1];
      if (second.chunk.partId === best.partId
          && second.chunk.kind === best.kind
          && second.chunk.text !== best.text
          && second.score >= ranked[0].score * 0.88
          && (answer.length + second.chunk.text.length) < 220) {
        answer = `${answer} ${second.chunk.text}`;
        for (const s of second.chunk.sources) sources.add(s);
      }
    }

    return {
      answer,
      partId: best.partId,
      sources: [...sources],
      title: best.title,
    };
  }

  // Convert technical symbols, formulas and units into clean spoken prose for TTS.
  const SUP_DIGITS = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };
  function formatForSpeech(text) {
    return String(text || '')
      .replace(/\s*\([^)]*(?:derived|μ₀|π|top-down photo|S\d+\s+slide)[^)]*\)/gi, '')
      .replace(/10⁻([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (_, d) => `10 to the minus ${[...d].map((c) => SUP_DIGITS[c] || c).join('')}`)
      .replace(/10\^-(\d+)/g, '10 to the minus $1')
      .replace(/N₂/g, 'nitrogen')
      .replace(/\bHe\b/g, 'helium')
      .replace(/R₀/g, 'R zero')
      .replace(/(\d)\s*×\s*Ø/g, '$1 of diameter ')
      .replace(/Ø\s*/g, 'diameter ')
      .replace(/±\s*/g, 'plus or minus ')
      .replace(/≈\s*/g, 'about ')
      .replace(/≤\s*/g, 'at most ')
      .replace(/≥\s*/g, 'at least ')
      .replace(/°C/g, ' degrees Celsius')
      .replace(/°/g, ' degrees')
      .replace(/(\d)\s*×\s*(\d)/g, '$1 by $2')
      .replace(/×/g, ' ')
      .replace(/(\d)\s*mm\b/g, '$1 millimetres')
      .replace(/(\d)\s*cm\b/g, '$1 centimetres')
      .replace(/(\d)\s*mT\b/g, '$1 millitesla')
      .replace(/(\d)\s*kV\b/g, '$1 kilovolts')
      .replace(/(\d)\s*eV\b/g, '$1 electronvolts')
      .replace(/(\d)\s*mbar\b/g, '$1 millibar')
      .replace(/(\d)\s*kg\b/g, '$1 kilograms')
      .replace(/(\d)\s*A\b/g, '$1 amps')
      .replace(/(\d)\s*T\b/g, '$1 tesla')
      .replace(/(\d)\s*L\b/g, '$1 litres')
      .replace(/(\d)\s*N\b/g, '$1 newtons')
      .replace(/\bUHV\b/g, 'ultra high vacuum')
      .replace(/\bOFHC\b/g, 'oxygen free copper')
      .replace(/\s+/g, ' ')
      .trim();
  }

  root.SPM1_VOICE = {
    ALIASES, normalize, matchPart, matchPiece, parseCommand,
    chunksFor, answerQuestion, formatForSpeech,
  };
})(typeof window !== 'undefined' ? window : globalThis);
