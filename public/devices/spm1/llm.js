// LLM voice assistant adapter for the MinimaK SPM1 anatomy page.
//
// Deliberately free of DOM and three.js code: builds a grounded prompt from the
// page's documentation + live scene snapshot + user guidance, calls a user-selected
// browser-compatible LLM API (Google Gemini, OpenAI, Anthropic Claude, OpenRouter,
// or a local/custom OpenAI-compatible server), and validates the structured action plan
// before index.html executes any scene change.
// Loaded as a classic script right after voice.js so file:// continues to work.
(function (root) {
  'use strict';

  const PROVIDERS = {
    builtin: {
      id: 'builtin',
      name: 'Built-in (Offline, no key)',
      shortName: 'Built-in',
      needsKey: false,
      apiBase: '',
      keyPlaceholder: '',
      models: [],
    },
    gemini: {
      id: 'gemini',
      name: 'Google Gemini',
      shortName: 'Gemini',
      needsKey: true,
      apiBase: 'https://generativelanguage.googleapis.com/v1beta',
      keyPlaceholder: 'AIza...',
      models: [
        { id: 'gemini-3.5-flash', label: 'Gemini 3.5 Flash (Fast · Recommended)' },
        { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash (Balanced)' },
        { id: 'gemini-4-carbon', label: 'Gemini 4 Carbon (Flagship)' },
        { id: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash-Lite (Budget)' },
      ],
    },
    openai: {
      id: 'openai',
      name: 'OpenAI GPT',
      shortName: 'GPT',
      needsKey: true,
      apiBase: 'https://api.openai.com/v1',
      keyPlaceholder: 'sk-...',
      models: [
        { id: 'gpt-6-luna', label: 'GPT-6 Luna (Fast voice)' },
        { id: 'gpt-6.2-sol', label: 'GPT-6.2 Sol (Balanced flagship)' },
        { id: 'gpt-6.3-astra', label: 'GPT-6.3 Astra (Top reasoning)' },
        { id: 'gpt-4.1-mini', label: 'GPT-4.1 mini (Standard fast)' },
        { id: 'gpt-4o-mini', label: 'GPT-4o mini (Legacy fast)' },
      ],
    },
    anthropic: {
      id: 'anthropic',
      name: 'Anthropic Claude',
      shortName: 'Claude',
      needsKey: true,
      apiBase: 'https://api.anthropic.com/v1',
      keyPlaceholder: 'sk-ant-...',
      models: [
        { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5 (Fast voice)' },
        { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5 (Balanced flagship)' },
        { id: 'claude-opus-5-5', label: 'Claude Opus 5.5 (Deep reasoning)' },
        { id: 'claude-fable-5-2', label: 'Claude Fable 5.2 (Scientific reasoning)' },
      ],
    },
    openrouter: {
      id: 'openrouter',
      name: 'OpenRouter (All top models, 1 key)',
      shortName: 'OpenRouter',
      needsKey: true,
      apiBase: 'https://openrouter.ai/api/v1',
      keyPlaceholder: 'sk-or-...',
      models: [
        { id: 'google/gemini-3.5-flash', label: 'Gemini 3.5 Flash (via OpenRouter)' },
        { id: 'openai/gpt-6.2-sol', label: 'GPT-6.2 Sol (via OpenRouter)' },
        { id: 'anthropic/claude-sonnet-5-5', label: 'Claude Sonnet 5.5 (via OpenRouter)' },
        { id: 'deepseek/deepseek-chat', label: 'DeepSeek Chat (via OpenRouter)' },
        { id: 'meta-llama/llama-4-maverick', label: 'Llama 4 Maverick (via OpenRouter)' },
      ],
    },
    custom: {
      id: 'custom',
      name: 'Local / Custom (Ollama, LM Studio, Proxy)',
      shortName: 'Local',
      needsKey: false,
      apiBase: 'http://localhost:11434/v1',
      keyPlaceholder: 'Optional Bearer key',
      models: [
        { id: 'llama3.2', label: 'Llama 3.2 (Ollama)' },
        { id: 'qwen2.5:7b', label: 'Qwen 2.5 7B (Ollama)' },
        { id: 'gemma3', label: 'Gemma 3 (Ollama)' },
      ],
    },
  };

  const GUIDANCE_PRESETS = {
    lab: {
      id: 'lab',
      label: 'Lab guide',
      text: 'Act as a crisp, Siri-like technical voice guide for the MinimaK SPM1 lab viewer. Keep spoken replies to 1–3 clear sentences, cite source IDs in `sources`, and use 3D actions whenever showing a component makes the answer clearer.',
    },
    student: {
      id: 'student',
      label: 'First-year student',
      text: 'Explain fusion, magnetic confinement, and vacuum hardware in plain language for a first-year physics student. Define jargon briefly and highlight or inspect the part you mention.',
    },
    technician: {
      id: 'technician',
      label: 'Technician',
      text: 'Focus on physical hardware: ConFlat/KF flange sizes, bolt counts, spanner sizes, copper gaskets, O-rings, disassembly steps, and clearly flag any "Awaiting owner data" gaps (never invent torque or leak limits).',
    },
    tour: {
      id: 'tour',
      label: 'Tour host',
      text: 'Proactively use the `tour` array (2–5 short visual beats with 3D camera actions) to guide the user step by step across the machine when they ask broad overview, subsystem, or operating questions.',
    },
  };

  const DEFAULT_CONFIG = {
    provider: 'builtin',
    model: 'gemini-3.5-flash',
    baseUrl: 'http://localhost:11434/v1',
    routing: 'hybrid',
    preset: 'lab',
    guidance: '',
    converse: false,
    rememberKey: false,
    apiKey: '',
  };

  const VALID_THEMES = new Set(['lab', 'greyscale', 'blueprint', 'dark']);
  const THEME_ALIASES = {
    lab: 'lab', colour: 'lab', color: 'lab', light: 'lab', 'fusion lab': 'lab',
    greyscale: 'greyscale', grayscale: 'greyscale', grey: 'greyscale',
    blueprint: 'blueprint', blue: 'blueprint',
    dark: 'dark', hologram: 'dark', holo: 'dark',
  };
  const VALID_VIEWS = new Set(['front', 'back', 'left', 'right', 'top', 'bottom', 'iso']);
  const VIEW_ALIASES = {
    front: 'front', back: 'back', rear: 'back', left: 'left', right: 'right',
    top: 'top', above: 'top', bottom: 'bottom', below: 'bottom', underneath: 'bottom',
    iso: 'iso', isometric: 'iso', 'three quarter': 'iso',
  };

  let digestCache = null;

  function flattenPieces(piecesObj) {
    if (!piecesObj || typeof piecesObj !== 'object') return [];
    const out = [];
    for (const [k, v] of Object.entries(piecesObj)) {
      if (Array.isArray(v)) out.push(k);
    }
    return out;
  }

  function buildGroundingDigest(docs, joints) {
    if (digestCache && digestCache.docs === docs && digestCache.joints === joints) {
      return digestCache.text;
    }
    const parts = docs?.PARTS || [];
    const groups = docs?.GROUPS || [];
    const lines = [];

    lines.push('GROUPS:');
    for (const g of groups) lines.push(`- ${g.id}: ${g.name}`);

    lines.push('\nPARTS (id | name | count | group | summary | specs | connects | pieces):');
    for (const p of parts) {
      const specs = (p.specs || [])
        .map((r) => `${r[0]}=${r[1]}${r[2] ? `[${r[2]}]` : ''}`)
        .join('; ');
      const con = (p.connects || []).join(',');
      const pcs = flattenPieces(p.pieces).join('; ');
      const kw = [p.what, p.know].filter(Boolean).join(' ');
      lines.push(
        `- ${p.id} | ${p.name} (x${p.count || 1}, ${p.group}, basis:${p.basis || 'spec'}) | ${kw}` +
        `${specs ? ` | Specs: ${specs}` : ''}` +
        `${con ? ` | Connects: ${con}` : ''}` +
        `${pcs ? ` | Pieces: ${pcs}` : ''}`,
      );
    }

    if (docs?.SUBDOCS) {
      lines.push('\nSUBPART SHEETS (id: title — key rows):');
      for (const [id, sd] of Object.entries(docs.SUBDOCS)) {
        const rows = (sd.rows || []).slice(0, 6).map((r) => `${r[0]}=${r[1]}`).join('; ');
        lines.push(`- ${id}: ${sd.title || id}${rows ? ` — ${rows}` : ''}`);
      }
    }

    if (docs?.GLOSSARY) {
      lines.push('\nGLOSSARY:');
      for (const [term, def] of Object.entries(docs.GLOSSARY)) {
        lines.push(`- ${term}: ${typeof def === 'string' ? def : def?.text || JSON.stringify(def)}`);
      }
    }

    if (docs?.JOINS) {
      lines.push('\nASSEMBLIES / JOINS:');
      for (const j of Object.values(docs.JOINS)) {
        const desc = typeof j === 'string' ? j : j?.text || j?.title || JSON.stringify(j);
        lines.push(`- ${desc}`);
      }
    }

    if (docs?.RUN) {
      lines.push('\nRUN GUIDE:');
      const r = docs.RUN;
      const steps = Array.isArray(r.steps) ? r.steps : (Array.isArray(r) ? r : []);
      steps.forEach((st, i) => {
        const txt = typeof st === 'string' ? st : `${st.title || st.name || ''}: ${st.text || st.body || ''}`;
        lines.push(`${i + 1}. ${txt}`);
      });
    }

    if (docs?.NOT_DRAWN?.length) {
      lines.push('\nNOT DRAWN / PLANNED UPGRADES (not on baseline SPM1 model):');
      for (const item of docs.NOT_DRAWN) {
        const txt = typeof item === 'string' ? item : `${item.name || item.title || ''}: ${item.text || item.note || ''}`;
        lines.push(`- ${txt}`);
      }
    }

    if (joints?.JOINTS?.length) {
      lines.push('\nVACUUM JOINTS REFERENCE (21 joints; Reference only — tightening torque, as-fitted bolt grades, and leak acceptance are Awaiting owner data):');
      for (const j of joints.JOINTS) {
        lines.push(`- ${j.id} | ${j.name} | ${j.kind} ${j.size} | ${j.side || ''}`);
      }
    }

    const text = lines.join('\n');
    digestCache = { docs, joints, text };
    return text;
  }

  function buildSystemPrompt({ docs, joints, scene, presetId, customGuidance }) {
    const preset = GUIDANCE_PRESETS[presetId] || GUIDANCE_PRESETS.lab;
    const trimmedCustom = String(customGuidance || '').trim().slice(0, 1200);
    const digest = buildGroundingDigest(docs, joints);

    return [
      'You are the interactive Siri-like voice assistant for the MinimaK SPM1 tabletop magnetised torus 3D anatomy viewer.',
      'Respond with a single valid JSON object matching this exact schema (no markdown outside JSON):',
      '{',
      '  "say": "Concise natural spoken answer in plain prose (no markdown lists/tables/asterisks).",',
      '  "sources": ["S1", "S4"],',
      '  "actions": [ { "action": "...", ... } ],',
      '  "tour": [ { "say": "Beat narration", "actions": [...], "pauseMs": 600 } ],',
      '  "focusPartId": "optional valid partId discussed when no selection action is issued, or null"',
      '}',
      '',
      'AVAILABLE ACTIONS (use only exact field names and valid IDs from the digest):',
      '- Navigation & inspection: {"action":"select","partId":"..."} | {"action":"focus","partId":"...","pieceLabel":"optional"} | {"action":"inspect","partId":"...","pieceLabel":"optional"} | {"action":"apart","partId":"...","pieceLabel":"optional"} | {"action":"attach","partId":"..."} | {"action":"done"} | {"action":"back"} | {"action":"home"}',
      '- Visibility & subsystems: {"action":"hide","partId":"..."} | {"action":"unhide","partId":"..."} | {"action":"unhideAll"} | {"action":"isolateGroup","group":"vessel|magnets|discharge|vacuum|diag|structure|power"} | {"action":"hideGroup","group":"..."} | {"action":"unhideGroup","group":"..."} | {"action":"showOnly","partIds":["id1","id2"]}',
      '- Sub-parts & pieces: {"action":"showSubpart","partId":"...","subLabel":"exact or partial sub-part name","keepSheet":true} | {"action":"stepPiece","step":1|-1} | {"action":"allPieces"} | {"action":"turnToSee"}',
      '- Machine states & joints: {"action":"explode","on":true|false} | {"action":"reassemble"} | {"action":"cutaway","on":true|false} | {"action":"ghost","on":true|false} | {"action":"joint","on":true|false,"partId":"gaskets|joints"} | {"action":"openJointById","jointId":"vessel-rb|...","in3d":true|false} | {"action":"stepDisassembly","step":1|-1|0} | {"action":"setStep","step":1..20|null} | {"action":"setSpread","value":0.4..2.5}',
      '- Camera & theme & docs: {"action":"view","view":"front|back|left|right|top|bottom|iso"} | {"action":"zoom","factor":0.4..2.5} | {"action":"rotate","dx":-180..180,"dy":-120..120} | {"action":"pan","dx":-240..240,"dy":-240..240} | {"action":"autorotate","on":true|false} | {"action":"theme","theme":"lab|greyscale|blueprint|dark"} | {"action":"install","on":true|false} | {"action":"runGuide"} | {"action":"close"}',
      '',
      'STRICT RULES:',
      '1. Ground every technical claim strictly in the SPM1 DIGEST below. Never invent dimensions, torques, leak limits, pressures, or procedures.',
      '2. Distinguish published specifications [S1..S13] from photo estimates, derived values, planned upgrades (NOT_DRAWN), and "Awaiting owner data" gaps.',
      '3. If a fact is not in the digest, say clearly in "say" that the SPM1 documentation on this page does not specify it.',
      '4. Use `actions` to execute one or multiple sequential steps (e.g. isolate magnets -> switch theme -> inspect TF coil). Leave `actions` empty for pure Q&A unless moving the camera helps.',
      '5. Use `tour` ONLY for explicit walkthrough/tour requests or when Tour Host guidance recommends a multi-beat sequence. When `tour` is non-empty, keep top-level `actions` empty so beats run in order.',
      '6. Format "say" for speech output (short sentences, avoid symbols like ** or markdown tables).',
      '',
      `ACTIVE GUIDANCE PRESET (${preset.label}): ${preset.text}`,
      trimmedCustom ? `USER CUSTOM GUIDANCE: ${trimmedCustom}` : 'USER CUSTOM GUIDANCE: (none)',
      '',
      `LIVE SCENE SNAPSHOT: ${JSON.stringify(scene || {})}`,
      '',
      'SPM1 GROUNDING DIGEST:',
      digest,
    ].join('\n');
  }

  function extractJson(text) {
    if (text && typeof text === 'object' && !Array.isArray(text)) return text;
    const raw = String(text || '').trim();
    if (!raw) return null;
    try { return JSON.parse(raw); } catch { /* continue */ }

    const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced) {
      try { return JSON.parse(fenced[1].trim()); } catch { /* continue */ }
    }

    const start = raw.indexOf('{');
    const end = raw.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try { return JSON.parse(raw.slice(start, end + 1)); } catch { /* continue */ }
    }
    return null;
  }

  function clampNum(v, lo, hi, fallback) {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(hi, Math.max(lo, n));
  }

  function resolvePieceLabel(pieces, partId, pieceLabel) {
    if (!pieceLabel || !Array.isArray(pieces)) return null;
    const target = String(pieceLabel).trim().toLowerCase();
    const candidates = pieces.filter((p) => !partId || p.part === partId);
    const exact = candidates.find((p) => p.label.toLowerCase() === target);
    if (exact) return exact.label;
    const partial = candidates.find((p) => p.label.toLowerCase().includes(target));
    return partial ? partial.label : null;
  }

  function validateAction(raw, { partIds, groupIds, jointIds, pieces }) {
    if (!raw || typeof raw !== 'object') return null;
    const action = String(raw.action || '').trim();
    if (!action) return null;

    const hasPart = (id) => typeof id === 'string' && partIds.has(id);

    switch (action) {
      case 'select':
      case 'attach':
      case 'hide':
      case 'unhide':
        return hasPart(raw.partId) ? { action, partId: raw.partId } : null;

      case 'focus':
      case 'inspect':
      case 'apart': {
        if (!hasPart(raw.partId)) return null;
        const pieceLabel = resolvePieceLabel(pieces, raw.partId, raw.pieceLabel);
        return { action, partId: raw.partId, pieceLabel };
      }

      case 'isolateGroup':
      case 'hideGroup':
      case 'unhideGroup':
        return typeof raw.group === 'string' && groupIds.has(raw.group)
          ? { action, group: raw.group }
          : null;

      case 'showOnly': {
        if (!Array.isArray(raw.partIds)) return null;
        const valid = [...new Set(raw.partIds.filter((id) => hasPart(id)))];
        return valid.length ? { action, partIds: valid } : null;
      }

      case 'showSubpart': {
        if (!hasPart(raw.partId)) return null;
        const subLabel = String(raw.subLabel || raw.sub || '').trim().slice(0, 120);
        if (!subLabel) return null;
        return { action, partId: raw.partId, subLabel, keepSheet: raw.keepSheet !== false };
      }

      case 'openJointById': {
        if (typeof raw.jointId !== 'string' || !jointIds.has(raw.jointId)) return null;
        return { action, jointId: raw.jointId, in3d: !!raw.in3d };
      }

      case 'setStep': {
        if (raw.step === null || raw.step === 0) return { action, step: null };
        const n = Math.round(Number(raw.step));
        if (!Number.isFinite(n) || n < 1 || n > 20) return null;
        return { action, step: n };
      }

      case 'setSpread':
        return { action, value: clampNum(raw.value, 0.4, 2.5, 1) };

      case 'spread':
        return { action, delta: clampNum(raw.delta, -1.0, 1.0, 0.3) };

      case 'stepDisassembly':
      case 'stepPiece': {
        const step = raw.step === 0 && action === 'stepDisassembly'
          ? 0
          : (Number(raw.step) < 0 ? -1 : 1);
        return { action, step };
      }

      case 'explode':
      case 'cutaway':
      case 'ghost':
      case 'autorotate':
      case 'install':
        return { action, on: !!raw.on };

      case 'joint': {
        const on = raw.on !== false;
        const partId = raw.partId === 'joints' || raw.partId === 'gaskets' ? raw.partId : null;
        return { action, on, partId };
      }

      case 'theme': {
        const key = String(raw.theme || '').trim().toLowerCase();
        const mapped = THEME_ALIASES[key] || (VALID_THEMES.has(key) ? key : null);
        return mapped ? { action, theme: mapped } : null;
      }

      case 'view': {
        const key = String(raw.view || '').trim().toLowerCase();
        const mapped = VIEW_ALIASES[key] || (VALID_VIEWS.has(key) ? key : null);
        return mapped ? { action, view: mapped } : null;
      }

      case 'zoom':
        return { action, factor: clampNum(raw.factor, 0.35, 3.0, 1.35) };

      case 'pan':
        return {
          action,
          dx: clampNum(raw.dx, -260, 260, 0),
          dy: clampNum(raw.dy, -260, 260, 0),
        };

      case 'rotate':
        return {
          action,
          dx: clampNum(raw.dx, -180, 180, 48),
          dy: clampNum(raw.dy, -120, 120, 0),
        };

      case 'unhideAll':
      case 'allPieces':
      case 'turnToSee':
      case 'runGuide':
      case 'reassemble':
      case 'done':
      case 'back':
      case 'home':
      case 'close':
        return { action };

      default:
        return null;
    }
  }

  function validatePlan(rawInput, docs, pieces, joints) {
    const obj = extractJson(rawInput);
    const sets = {
      partIds: new Set((docs?.PARTS || []).map((p) => p.id)),
      groupIds: new Set((docs?.GROUPS || []).map((g) => g.id)),
      jointIds: new Set((joints?.JOINTS || []).map((j) => j.id)),
      pieces: pieces || [],
    };

    if (!obj || typeof obj !== 'object') {
      const text = typeof rawInput === 'string' ? rawInput.trim() : '';
      return {
        say: text || 'I did not get a readable answer back from the AI.',
        sources: [],
        actions: [],
        tour: [],
        focusPartId: null,
      };
    }

    const say = String(obj.say ?? obj.answer ?? obj.message ?? '').trim();
    const sources = [];
    if (Array.isArray(obj.sources)) {
      const seen = new Set();
      for (const s of obj.sources) {
        const clean = String(s || '').trim().slice(0, 32);
        if (clean && !seen.has(clean)) {
          seen.add(clean);
          sources.push(clean);
        }
        if (sources.length >= 8) break;
      }
    }

    const actions = [];
    if (Array.isArray(obj.actions)) {
      for (const item of obj.actions) {
        const valid = validateAction(item, sets);
        if (valid) actions.push(valid);
        if (actions.length >= 8) break;
      }
    }

    const tour = [];
    if (Array.isArray(obj.tour)) {
      for (const beat of obj.tour) {
        if (!beat || typeof beat !== 'object') continue;
        const beatActions = [];
        if (Array.isArray(beat.actions)) {
          for (const a of beat.actions) {
            const valid = validateAction(a, sets);
            if (valid) beatActions.push(valid);
            if (beatActions.length >= 4) break;
          }
        }
        const beatSay = String(beat.say || '').trim();
        if (!beatSay && !beatActions.length) continue;
        tour.push({
          say: beatSay,
          actions: beatActions,
          pauseMs: clampNum(beat.pauseMs, 0, 4000, 650),
        });
        if (tour.length >= 6) break;
      }
    }

    const focusPartId = typeof obj.focusPartId === 'string' && sets.partIds.has(obj.focusPartId)
      ? obj.focusPartId
      : null;

    return {
      say,
      sources,
      actions: tour.length ? [] : actions,
      tour,
      focusPartId,
    };
  }

  function shouldUseLLM(rawTranscript, localCmd, config) {
    if (!config || !config.provider || config.provider === 'builtin') return false;
    if (localCmd && (localCmd.action === 'close' || localCmd.action === 'none')) return false;
    if (config.routing === 'always') return true;

    const clean = String(rawTranscript || '').trim().toLowerCase();
    if (!localCmd || localCmd.action === 'unknown' || localCmd.action === 'question' || localCmd.action === 'help') {
      return true;
    }

    if (/\b(and then|then|also|compare|difference|versus|vs|tour|walk\s*through|walk me|guide me|only|just the|isolate|subsystem|group|all the|except|without|step \d|sub-?part|explain|why|how)\b/.test(clean)) {
      return true;
    }

    if (/\b(show me|focus on|zoom in on|close ?up on|highlight)\b/.test(clean)
        && /\b(sub-?part|on the|of the|in the|gasket|bolts?|nuts?|flange|glass|o-?ring|former|winding|clamp|screw|liner|cap|knob|cross|reducer|insulator)\b/.test(clean)) {
      return true;
    }

    if (clean.length >= 26 && /[,;]|\b(and|while)\b/.test(clean)) {
      return true;
    }

    return false;
  }

  const ANTHROPIC_TOOL = {
    name: 'spm1_assistant',
    description: 'Respond to the MinimaK SPM1 user with spoken explanation, citations, and optional 3D viewer actions or guided tour.',
    input_schema: {
      type: 'object',
      properties: {
        say: { type: 'string' },
        sources: { type: 'array', items: { type: 'string' } },
        actions: { type: 'array', items: { type: 'object' } },
        tour: { type: 'array', items: { type: 'object' } },
        focusPartId: { type: ['string', 'null'] },
      },
      required: ['say'],
    },
  };

  function friendlyHttpError(status, bodyText, providerId) {
    let detail = '';
    try {
      const parsed = JSON.parse(bodyText);
      detail = parsed?.error?.message || parsed?.message || '';
    } catch {
      detail = String(bodyText || '').slice(0, 140);
    }
    if (status === 401 || status === 403) {
      const extra = providerId === 'anthropic'
        ? ' Verify your API key and confirm direct browser access (CORS) is enabled.'
        : ' Verify your API key.';
      return `Authentication rejected (${status}).${extra}`;
    }
    if (status === 404) return `Model not found (404).${detail ? ` ${detail}` : ' Check the model ID.'}`;
    if (status === 429) return 'Rate limit or quota reached (429). Try again shortly or pick a faster model.';
    return `AI request failed (${status})${detail ? `: ${detail}` : ''}`;
  }

  function mergeSignals(callerSignal, timeoutMs) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(new Error('Request timed out')), timeoutMs);
    const onCallerAbort = () => ctrl.abort(callerSignal.reason || new Error('Cancelled'));
    if (callerSignal) {
      if (callerSignal.aborted) onCallerAbort();
      else callerSignal.addEventListener('abort', onCallerAbort, { once: true });
    }
    return {
      signal: ctrl.signal,
      cleanup() {
        clearTimeout(timer);
        if (callerSignal) callerSignal.removeEventListener('abort', onCallerAbort);
      },
    };
  }

  function buildOpenAIMessages(systemPrompt, history, transcript) {
    const msgs = [{ role: 'system', content: systemPrompt }];
    for (const m of (history || []).slice(-12)) {
      if (m && (m.role === 'user' || m.role === 'assistant') && m.content) {
        msgs.push({ role: m.role, content: String(m.content) });
      }
    }
    msgs.push({ role: 'user', content: String(transcript || '') });
    return msgs;
  }

  function buildGeminiContents(history, transcript) {
    const contents = [];
    for (const m of (history || []).slice(-12)) {
      if (!m || !m.content) continue;
      contents.push({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: String(m.content) }],
      });
    }
    contents.push({ role: 'user', parts: [{ text: String(transcript || '') }] });
    return contents;
  }

  function buildAnthropicMessages(history, transcript) {
    const msgs = [];
    for (const m of (history || []).slice(-12)) {
      if (!m || !m.content) continue;
      msgs.push({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: String(m.content),
      });
    }
    msgs.push({ role: 'user', content: String(transcript || '') });
    return msgs;
  }

  function siteOriginHeader() {
    try {
      const origin = root.location?.origin;
      if (origin && origin !== 'null') return origin;
    } catch { /* ignore */ }
    return 'https://minimak.local';
  }

  async function askLLM({ config, transcript, history, docs, joints, pieces, scene, signal, fetchImpl }) {
    const fn = fetchImpl || root.fetch;
    if (typeof fn !== 'function') throw new Error('Fetch API is not available.');
    const providerId = config?.provider || 'builtin';
    const spec = PROVIDERS[providerId];
    if (!spec || providerId === 'builtin') throw new Error('No external AI provider selected.');

    const apiKey = String(config.apiKey || '').trim();
    if (spec.needsKey && !apiKey) throw new Error(`Enter your ${spec.name} API key first.`);

    const model = String(config.model || spec.models[0]?.id || '').trim();
    if (!model) throw new Error('Select or enter an AI model ID.');

    const baseUrl = String(providerId === 'custom' ? (config.baseUrl || spec.apiBase) : spec.apiBase)
      .trim()
      .replace(/\/+$/, '');
    const systemPrompt = buildSystemPrompt({
      docs,
      joints,
      scene,
      presetId: config.preset,
      customGuidance: config.guidance,
    });

    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const { signal: mergedSignal, cleanup } = mergeSignals(signal, 25000);

    try {
      let url;
      let headers;
      let bodyObj;

      if (providerId === 'gemini') {
        url = `${baseUrl}/models/${encodeURIComponent(model)}:generateContent`;
        headers = {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        };
        bodyObj = {
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: buildGeminiContents(history, transcript),
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.2,
          },
        };
      } else if (providerId === 'anthropic') {
        url = `${baseUrl}/messages`;
        headers = {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        };
        bodyObj = {
          model,
          max_tokens: 900,
          system: systemPrompt,
          messages: buildAnthropicMessages(history, transcript),
          tools: [ANTHROPIC_TOOL],
          tool_choice: { type: 'tool', name: 'spm1_assistant' },
        };
      } else {
        url = `${baseUrl}/chat/completions`;
        headers = { 'Content-Type': 'application/json' };
        if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
        if (providerId === 'openrouter') {
          headers['HTTP-Referer'] = siteOriginHeader();
          headers['X-Title'] = 'MinimaK SPM1 Anatomy';
        }
        bodyObj = {
          model,
          messages: buildOpenAIMessages(systemPrompt, history, transcript),
          temperature: 0.2,
          response_format: { type: 'json_object' },
        };
      }

      let res = await fn(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(bodyObj),
        signal: mergedSignal,
      });

      // Some local OpenAI-compatible servers reject response_format: json_object. Retry once without it.
      if (!res.ok && res.status === 400 && providerId === 'custom' && bodyObj.response_format) {
        const retryBody = { ...bodyObj };
        delete retryBody.response_format;
        res = await fn(url, {
          method: 'POST',
          headers,
          body: JSON.stringify(retryBody),
          signal: mergedSignal,
        });
      }

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new Error(friendlyHttpError(res.status, errText, providerId));
      }

      const data = await res.json();
      let rawPayload = null;

      if (providerId === 'gemini') {
        rawPayload = (data?.candidates?.[0]?.content?.parts || [])
          .map((p) => p.text || '')
          .join('\n')
          .trim();
      } else if (providerId === 'anthropic') {
        const blocks = Array.isArray(data?.content) ? data.content : [];
        const toolBlock = blocks.find((b) => b.type === 'tool_use' && b.input);
        if (toolBlock) rawPayload = toolBlock.input;
        else rawPayload = blocks.map((b) => b.text || '').join('\n').trim();
      } else {
        rawPayload = data?.choices?.[0]?.message?.content ?? '';
      }

      const plan = validatePlan(rawPayload, docs, pieces, joints);
      const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
      return {
        plan,
        rawText: typeof rawPayload === 'string' ? rawPayload : JSON.stringify(rawPayload),
        provider: providerId,
        model,
        latencyMs: Math.round(t1 - t0),
      };
    } finally {
      cleanup();
    }
  }

  async function fetchProviderModels(config, fetchImpl) {
    const fn = fetchImpl || root.fetch;
    if (typeof fn !== 'function') throw new Error('Fetch API is not available.');
    const providerId = config?.provider || 'builtin';
    const spec = PROVIDERS[providerId];
    if (!spec || providerId === 'builtin') return [];

    const apiKey = String(config.apiKey || '').trim();
    if (spec.needsKey && !apiKey) throw new Error(`Enter your ${spec.name} API key to fetch live models.`);

    const baseUrl = String(providerId === 'custom' ? (config.baseUrl || spec.apiBase) : spec.apiBase)
      .trim()
      .replace(/\/+$/, '');

    const { signal, cleanup } = mergeSignals(null, 15000);
    try {
      let url;
      let headers = {};

      if (providerId === 'gemini') {
        url = `${baseUrl}/models?pageSize=100`;
        headers = { 'x-goog-api-key': apiKey };
      } else if (providerId === 'anthropic') {
        url = `${baseUrl}/models`;
        headers = {
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        };
      } else {
        url = `${baseUrl}/models`;
        if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
      }

      const res = await fn(url, { method: 'GET', headers, signal });
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new Error(friendlyHttpError(res.status, errText, providerId));
      }

      const data = await res.json();
      if (providerId === 'gemini') {
        return (data?.models || [])
          .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
          .map((m) => {
            const id = String(m.name || '').replace(/^models\//, '');
            return { id, label: m.displayName ? `${m.displayName} (${id})` : id };
          })
          .filter((m) => m.id)
          .slice(0, 60);
      }

      let rows = Array.isArray(data?.data) ? data.data : (Array.isArray(data?.models) ? data.models : []);
      if (providerId === 'openai') {
        rows = rows.filter((m) => /^(gpt-|o[1-9]|chatgpt-)/.test(m.id || '') && !/realtime|audio|transcribe|tts|image|search/i.test(m.id || ''));
      }
      return rows
        .map((m) => {
          const id = m.id || m.name || '';
          const label = m.display_name || m.name || id;
          return { id, label: label === id ? id : `${label} (${id})` };
        })
        .filter((m) => m.id)
        .slice(0, 80);
    } finally {
      cleanup();
    }
  }

  async function testConnection({ config, docs, joints, pieces, scene, fetchImpl }) {
    const res = await askLLM({
      config,
      transcript: 'Reply with {"say":"Connected to SPM1.","sources":[],"actions":[],"tour":[]} and take no 3D action.',
      history: [],
      docs,
      joints,
      pieces,
      scene,
      fetchImpl,
    });
    return { ok: true, model: res.model, latencyMs: res.latencyMs, say: res.plan.say };
  }

  root.SPM1_LLM = {
    PROVIDERS,
    GUIDANCE_PRESETS,
    DEFAULT_CONFIG,
    buildGroundingDigest,
    buildSystemPrompt,
    extractJson,
    validatePlan,
    shouldUseLLM,
    askLLM,
    fetchProviderModels,
    testConnection,
  };
})(typeof window !== 'undefined' ? window : globalThis);
