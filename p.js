// src/ai/brain.ts
var OPEN_HOST = "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions";
var OPEN_MODELS = [["gpt-oss-120b", { reasoning_effort: "medium" }], ["Mistral-Small-3.2-24B-Instruct-2506", {}], ["Meta-Llama-3_3-70B-Instruct", {}], ["gpt-oss-20b", { reasoning_effort: "low" }], ["gemma-4-26b-a4b", {}], ["DeepSeek-V4.1-Flash-1017", {}], ["qwen3.6-35b-a3b", {}]];
var WIDE_HOST = "https://ai-gateway.kilo.ai/api/v1/chat/completions";
var WIDE_MODELS = ["kilo-auto/free", "nvidia/nemotron-3.5-lightning:free"];

// src/design/sceneList.ts
var SCENES = [
  { id: "auto", name: "A mix", n: 0 },
  { id: "night", name: "Night mosque", n: 1 },
  { id: "desert", name: "Desert", n: 2 },
  { id: "aurora", name: "Emerald sky", n: 3 },
  { id: "water", name: "Water", n: 4 },
  { id: "marble", name: "Marble", n: 5 },
  { id: "arches", name: "Arches", n: 6 },
  { id: "light", name: "Soft light", n: 0 },
  { id: "plain", name: "Plain", n: 0 }
];

// src/design/look.ts
var BUILT_IN = { greeting: "Greeting and name", continue: "Continue reading", actions: "Main buttons", prayer: "Next prayer", rings: "Today\u2019s circles", khatm: "Finish the Quran plan", ramadan: "Ramadan times", ayah: "Ayah of the day", bookmarks: "Bookmarks", often: "Often read surahs", together: "Groups and offline", topics: "Topics", juz: "Jump to a juz" };
var CUSTOM = { card: "Card with a button", words: "Words", art: "Drawing", space: "Empty space" };
var ROUTES = { "/read": "Read", "/quran": "Surah list", "/listen": "Listen", "/hifz": "Memorise", "/recite": "Recite to the app", "/study": "Ask", "/groups": "Groups", "/downloads": "Offline", "/worship": "Prayer times", "/khatm": "Finish the Quran", "/insights": "My progress", "/saved": "Bookmarks", "/premium": "Premium", "/reciters": "Reciters" };
var b = (type, more = {}) => ({ id: type, type, ...more });
var PLAIN = { v: 1, name: "Everyday", glass: "calm", scene: "auto", dark: {}, light: {}, round: 18, dust: "quiet", decor: "none", arrive: "fade", greeting: "", home: [b("greeting"), b("continue"), b("actions"), b("prayer"), b("rings"), b("khatm"), b("ayah"), b("bookmarks"), b("together"), b("often"), b("ramadan", { hidden: true }), b("topics", { hidden: true }), b("juz", { hidden: true })] };
var RAMADAN = { ...PLAIN, name: "Ramadan", dark: { bg: "#07101F", card: "#101C31", text: "#F3EFE4", soft: "#B4BDCC", accent: "#E3B765", second: "#5FB9A0" }, light: { bg: "#F6F2E8", text: "#16233A", soft: "#4C5A72", accent: "#8A5F14" }, round: 22, decor: "lanterns", arrive: "rise", greeting: "Ramadan Mubarak", home: [b("greeting"), b("ramadan"), b("continue"), b("actions"), b("khatm"), b("ayah"), b("rings"), b("together"), b("bookmarks"), b("prayer", { hidden: true }), b("often", { hidden: true }), b("topics", { hidden: true }), b("juz", { hidden: true })] };
var EID = { ...PLAIN, name: "Eid", dark: { bg: "#0B1512", card: "#13221D", text: "#F2EFE5", soft: "#B3C0B9", accent: "#DDBB6C" }, light: { bg: "#F7F5EC", text: "#17261F", soft: "#4D5F56", accent: "#6E5A12" }, round: 24, decor: "crescent", arrive: "rise", greeting: "Eid Mubarak", home: PLAIN.home };
var HEX = /^#[0-9a-f]{6}$/i;
var lum = (h) => {
  const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
var contrast = (x, y) => {
  const [a, c] = [lum(x), lum(y)].sort((p, q) => q - p);
  return (a + 0.05) / (c + 0.05);
};
var BASE = { dark: { bg: "#050506", card: "#121315", text: "#F0EADC", soft: "#B3ADA0", accent: "#C8AA70", second: "#4FB58C" }, light: { bg: "#F8F7F3", card: "#FFFFFF", text: "#1D1C1A", soft: "#57544C", accent: "#7F6226", second: "#1D6B4F" } };
function colours(kind, want, notes = []) {
  const base = BASE[kind];
  const c = { ...base };
  for (const k of Object.keys(base)) if (typeof want[k] === "string" && HEX.test(want[k])) c[k] = want[k];
  const say = (t) => notes.push(`${kind === "dark" ? "Dark" : "Light"}: ${t}`);
  if (kind === "dark" ? lum(c.bg) > 0.09 : lum(c.bg) < 0.6) {
    say(`the background was too ${kind === "dark" ? "bright" : "dark"} for the Quran text, so the usual one was kept`);
    c.bg = base.bg;
  }
  if (kind === "dark" ? lum(c.card) > 0.14 : lum(c.card) < 0.55) {
    say("the card colour was changed back so words stay readable");
    c.card = base.card;
  }
  const fit = (k, min, what) => {
    if (Math.min(contrast(c[k], c.bg), contrast(c[k], c.card)) < min) {
      say(`${what} were too faint, so the usual colour was kept`);
      c[k] = base[k];
    }
  };
  fit("text", 7, "the words");
  fit("soft", 4.5, "the small words");
  fit("accent", 3.6, "buttons and highlights");
  fit("second", 3.2, "the second colour");
  return c;
}
function toward(hex, light, ok) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  for (let k = 0; k <= 1; k += 0.02) {
    const h = `#${c.map((v) => Math.round(light ? v + (255 - v) * k : v * (1 - k)).toString(16).padStart(2, "0")).join("")}`.toUpperCase();
    if (ok(h)) return h;
  }
  return light ? "#FFFFFF" : "#000000";
}
function suit(kind, want) {
  const w = Object.fromEntries(Object.entries(want).filter(([k, v]) => k in BASE[kind] && typeof v === "string" && HEX.test(v)));
  const dark = kind === "dark";
  const c = { ...BASE[kind], ...w };
  if (w.bg) c.bg = toward(w.bg, !dark, (h) => dark ? lum(h) <= 0.035 : lum(h) >= 0.78);
  if (w.card) c.card = toward(w.card, !dark, (h) => dark ? lum(h) <= 0.06 : lum(h) >= 0.82);
  else if (w.bg) c.card = toward(c.bg, true, (h) => dark ? lum(h) >= lum(c.bg) + 0.012 : lum(h) >= Math.min(0.98, lum(c.bg) + 0.1));
  const clear = (k, min) => {
    c[k] = toward(c[k], dark, (h) => Math.min(contrast(h, c.bg), contrast(h, c.card)) >= min + 0.05);
  };
  clear("text", 7);
  clear("soft", 4.5);
  clear("accent", 3.6);
  clear("second", 3.2);
  return Object.fromEntries(Object.keys(c).filter((k) => c[k] !== BASE[kind][k]).map((k) => [k, c[k]]));
}
var pick = (v, of, or) => of.includes(v) ? v : or;
var words = (v, n) => (typeof v === "string" ? v.replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, n) : void 0) || void 0;
var num = (v, lo, hi, or) => typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or;
var quranic = (t) => t && /[\u06d6-\u06ed\u0671\u08f0-\u08f2]/.test(t) ? void 0 : t;
function normalise(raw, notes = []) {
  const r = raw && typeof raw === "object" ? raw : {};
  const obj = (v) => v && typeof v === "object" ? v : {};
  const all = { ...BUILT_IN, ...CUSTOM };
  const tinted = (v) => typeof v === "string" && HEX.test(v) ? { tint: v.toUpperCase() } : {};
  const seen = /* @__PURE__ */ new Set();
  const home = [];
  for (const x of Array.isArray(r.home) ? r.home.slice(0, 40) : PLAIN.home) {
    const q = x ?? {};
    if (typeof q.type !== "string" || !Object.hasOwn(all, q.type)) {
      notes.push(`\u201C${String(q.type).slice(0, 30)}\u201D is not a part this app has, so it was left out`);
      continue;
    }
    const type = q.type;
    if (type in BUILT_IN) {
      if (seen.has(type)) continue;
      seen.add(type);
      home.push({ id: type, type, ...q.hidden === true ? { hidden: true } : {}, ...tinted(q.tint) });
      continue;
    }
    let id = typeof q.id === "string" && /^[\w-]{1,40}$/.test(q.id) ? q.id : `${type}-${home.length}`;
    while (seen.has(id)) id += "x";
    seen.add(id);
    const title = quranic(words(q.title, 80));
    const text = quranic(words(q.text, 400));
    if (q.title && !title || q.text && !text) notes.push("Quran text cannot be typed into a design; use the Ayah of the day part");
    const path = typeof q.path === "string" && q.path.length < 12e3 && /^[MmLlHhVvCcSsQqTtAaZz0-9eE\s,.+-]+$/.test(q.path) ? q.path : void 0;
    const to = typeof q.to === "string" && Object.hasOwn(ROUTES, q.to) ? q.to : void 0;
    home.push({ id, type, ...q.hidden === true ? { hidden: true } : {}, ...q.half === true ? { half: true } : {}, title, text, button: words(q.button, 40), to, ...tinted(q.tint), fill: pick(q.fill, ["card", "accent", "none"], "card"), align: pick(q.align, ["left", "center"], "left"), path, size: num(q.size, 8, 360, type === "space" ? 24 : 120), move: pick(q.move, ["none", "fade", "rise", "float", "glow", "sway", "turn"], "none") });
  }
  for (const t of Object.keys(BUILT_IN)) if (!seen.has(t)) home.push({ id: t, type: t, hidden: true });
  if (!home.some((h) => h.type === "continue" && !h.hidden)) {
    notes.push("Continue reading always stays on Home");
    const i = home.findIndex((h) => h.type === "continue");
    home[i] = b("continue");
  }
  const dark = obj(r.dark), light = obj(r.light);
  const keep = (k, w) => {
    const c = colours(k, w, notes);
    return Object.fromEntries(Object.keys(c).filter((n) => c[n] !== BASE[k][n]).map((n) => [n, c[n]]));
  };
  return { v: 1, name: words(r.name, 60) ?? "My design", glass: pick(r.glass, ["solid", "calm", "clear"], "calm"), scene: pick(r.scene, SCENES.map((x) => x.id), "auto"), dark: keep("dark", dark), light: keep("light", light), round: num(r.round, 0, 32, 18), dust: pick(r.dust, ["off", "quiet", "full"], "quiet"), decor: pick(r.decor, ["none", "lanterns", "crescent", "stars", "arches"], "none"), arrive: pick(r.arrive, ["none", "fade", "rise"], "fade"), greeting: quranic(words(r.greeting, 60)) ?? "", home };
}
var BRIEF = (now) => `You are designing the look of a Quran app called Quran Ultra. Reply with ONE JSON object only, no other text and no comments.

Rules
- Keep it calm, respectful and easy to read. The Quran text itself cannot be changed and must not appear in your JSON.
- "dark" and "light" hold colours as #RRGGBB: bg, card, text, soft, accent (buttons), second (progress and things that are on). Dark backgrounds must be very dark and light ones very light, with strong contrast.
- "round" is corner roundness 0 to 32. "dust" is off, quiet or full. "decor" is none, lanterns, crescent, stars or arches. "arrive" is how parts appear: none, fade or rise.
- "glass" is how see-through cards are: solid, calm or clear. "scene" is the background: ${SCENES.map((x) => x.id).join(", ")} (plain shows only the bg colour).
- Any part may have "tint":"#RRGGBB", its own card colour.
- "greeting" is a short line shown on Home, or "".
- "home" is the list of parts, top to bottom. Built-in parts: ${Object.entries(BUILT_IN).map(([k, v]) => `${k} (${v})`).join(", ")}. Give each as {"type":"rings"}, and add "hidden":true to hide one.
- You may add your own parts: {"type":"card","title","text","button","to","fill":"card|accent|none","half":true}, {"type":"words","title","text","align":"left|center"}, {"type":"art","path":"SVG path data in a 100 by 100 box","size":120,"move":"none|float|glow|sway|turn"}, {"type":"space","size":24}. Each needs a unique "id".
- "to" can only be one of: ${Object.keys(ROUTES).join(", ")}.

The design now:
${JSON.stringify(now, null, 1)}

What I want: `;

// studio/ai.ts
var rest = /* @__PURE__ */ new Map();
function firstJson(t) {
  for (let i = t.indexOf("{"); i >= 0; i = t.indexOf("{", i + 1)) {
    let deep = 0, str = false;
    for (let k = i; k < t.length; k++) {
      const c = t[k];
      if (str) {
        if (c === "\\") k++;
        else if (c === '"') str = false;
        continue;
      }
      if (c === '"') str = true;
      else if (c === "{") deep++;
      else if (c === "}" && !--deep) {
        try {
          return JSON.parse(t.slice(i, k + 1).replace(/,\s*([}\]])/g, "$1"));
        } catch {
          break;
        }
      }
    }
  }
  return null;
}
function merge(now, patch, notes = []) {
  const obj = (v) => v && typeof v === "object" ? v : {};
  const next = { ...now, ...patch, dark: patch.dark ? suit("dark", { ...now.dark, ...obj(patch.dark) }) : now.dark, light: patch.light ? suit("light", { ...now.light, ...obj(patch.light) }) : now.light, name: typeof patch.name === "string" ? patch.name : now.name };
  if ((obj(patch.dark).bg || obj(patch.light).bg) && !patch.scene) next.scene = "plain";
  return normalise(next, notes);
}
async function ask(text, now, chosen) {
  const messages = [{ role: "system", content: `${BRIEF(now)}

For this conversation: return ONLY the top-level keys that change, as one JSON object. If you change "home", return the whole list with every part that should stay, keeping each "id". Add a key "say": one short plain sentence telling the owner what you changed. Make tasteful, complete choices: when asked for a mood or theme, set dark, light, scene, decor, round, and tints where they help.` }, { role: "user", content: `${text.slice(0, 1500)}${chosen ? `
(The owner has selected the part with id "${chosen}".)` : ""}` }];
  const doors = [...OPEN_MODELS.map(([model, extra]) => ({ url: OPEN_HOST, model, extra })), ...WIDE_MODELS.map((model) => ({ url: WIDE_HOST, model, extra: {} }))];
  let offline = 0;
  for (const { url, model, extra } of doors) {
    if ((rest.get(model) ?? 0) > Date.now()) continue;
    const stop = new AbortController();
    const late = setTimeout(() => stop.abort(), 45e3);
    try {
      const r = await fetch(url, { method: "POST", signal: stop.signal, headers: { "content-type": "application/json" }, body: JSON.stringify({ model, messages, temperature: 0.5, max_tokens: 5e3, ...extra }) });
      if (!r.ok) {
        rest.set(model, Date.now() + (r.status === 429 ? 3e4 : 6e5));
        continue;
      }
      const j = await r.json();
      const p = firstJson(j.choices?.[0]?.message?.content ?? "");
      if (!p) continue;
      return { look: merge(now, p), say: typeof p.say === "string" ? p.say.replace(/[<>]/g, "").slice(0, 200) : "Done." };
    } catch {
      if (++offline >= 3) break;
    } finally {
      clearTimeout(late);
    }
  }
  throw new Error("The free AI is busy right now. Try again in half a minute, or say it more simply, such as \u201Cblue buttons\u201D or \u201Chide the circles\u201D.");
}

// ../../../tmp/p8.ts
var o = document.getElementById("o");
document.getElementById("b").onclick = async () => {
  for (const t of ["a calm Laylat al-Qadr night", "make it feel like Madinah at sunrise, warm and light", "I want the prayer card first and in emerald, and a card about reading Al-Kahf on Friday that opens the reader", "\u062E\u0644\u064A\u0647 \u0647\u0627\u062F\u064A \u0648\u0628\u0633\u064A\u0637 \u0628\u0627\u0644\u0644\u0648\u0646 \u0627\u0644\u0623\u062E\u0636\u0631"]) {
    const s = Date.now();
    try {
      const r = await ask(t, PLAIN, null);
      o.textContent += `
> ${t} (${Math.round((Date.now() - s) / 1e3)} s)
${r.say}
${JSON.stringify({ ...r.look, home: r.look.home.filter((b2) => !b2.hidden).map((b2) => b2.type + (b2.tint ?? "") + (b2.title ? `"${b2.title}"\u2192${b2.to}` : "")) })}
`;
    } catch (e) {
      o.textContent += `
> ${t} (${Math.round((Date.now() - s) / 1e3)} s) ERROR ${e.message}
`;
    }
  }
  o.textContent += "\nALL DONE";
};
