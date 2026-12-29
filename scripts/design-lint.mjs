#!/usr/bin/env node
// Canonical Shade design linter. Home: Shade-DS scripts/design-lint.mjs
// Vendored byte-identical into starfall-agent, winpod, browserpod, droidpod.
// Reuse, never reinvent: fix the shared component/token, not the call site.
// Config: design-lint.config.json { roots[], tokenFiles[], canonicalDirs[],
//   allowlist[{rule,path,reason}] } — every allowlist entry needs a reason.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { createHash } from 'node:crypto';

const root = process.cwd();
const cfgPath = join(root, 'design-lint.config.json');
const cfg = existsSync(cfgPath) ? JSON.parse(readFileSync(cfgPath, 'utf8')) : {};
const roots = cfg.roots?.length ? cfg.roots : ['src'];
const tokenFiles = cfg.tokenFiles ?? [];
const canonicalDirs = cfg.canonicalDirs ?? [];
const allowlist = cfg.allowlist ?? [];
const exclude = cfg.exclude ?? [];
const required = cfg.required ?? [];
const forbidden = cfg.forbidden ?? [];
for (const e of exclude) {
  if (!e.path || !e.reason) {
    console.error(`design-lint: exclude entry missing path/reason: ${JSON.stringify(e)}`);
    process.exit(2);
  }
}
const excluded = (f) => exclude.some((e) => f === e.path || f.startsWith(e.path.replace(/\/?$/, '/')));
for (const a of allowlist) {
  if (!a.rule || !a.path || !a.reason) {
    console.error(`design-lint: allowlist entry missing rule/path/reason: ${JSON.stringify(a)}`);
    process.exit(2);
  }
}
for (const a of allowlist) {
  if (a.reason.length < 20 || /^(src|ui\/src|components)\/?$/.test(a.path)) {
    console.error(`design-lint: allowlist too broad or reason too thin (Shifat: no loose ends): ${JSON.stringify(a)}`);
    process.exit(2);
  }
}
for (const r of [...required, ...forbidden]) {
  if (!r.path || !r.pattern || !r.reason || r.reason.length < 20) {
    console.error(`design-lint: required/forbidden entry needs path/pattern/reason>=20: ${JSON.stringify(r)}`);
    process.exit(2);
  }
  try { new RegExp(r.pattern); } catch { console.error(`design-lint: bad pattern ${r.pattern}`); process.exit(2); }
}
const EXT = /\.(tsx?|jsx?|css|html)$/;
const SKIP = /(^|\/)(node_modules|dist|build|\.git|coverage)(\/|$)/;

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  if (statSync(dir).isFile()) { // a root may be one file (e.g. Theme.tsx)
    const rel = relative(root, dir).split(sep).join('/');
    if (EXT.test(rel) && !excluded(rel)) out.push(rel);
    return out;
  }
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const rel = relative(root, p).split(sep).join('/');
    if (SKIP.test(rel) || excluded(rel)) continue;
    if (statSync(p).isDirectory()) walk(p, out);
    else if (EXT.test(name)) out.push(rel);
  }
  return out;
}
const isToken = (f) => tokenFiles.some((t) => f === t || f.endsWith('/' + t) || f.includes(t));
const isCanonical = (f) => canonicalDirs.some((d) => f === d || f.startsWith(d.replace(/\/?$/, '/')));
const allowed = (rule, f) => allowlist.some((a) => a.rule === rule && (f === a.path || f.startsWith(a.path)));

// Whole-value reset only: none/0/0px (quoted TSX forms included).
// '0px solid red' is a painted border, not a reset.
const RESET = /^['"`]?(none|0|0px|0rem|0em)['"`]?$/;
function borderViolation(line) {
  const decl = /\b(border|outline)(?:-(?:top|right|bottom|left|width|style|color)|Top|Right|Bottom|Left|Width|Style|Color)?\s*:\s*([^,;}]+)/g;
  for (const m of line.matchAll(decl)) {
    const value = m[2].trim();
    if (RESET.test(value) || value.startsWith('{')) continue; // token-object definition, paints nothing
    if (/var\(--shade-|getBorder1px|getOutline2px|theme\.|transparent/.test(value)) continue;
    return true;
  }
  return false;
}
const KNOWN_TOKENS = new Set([
  ...['2XS','XS','S','M','L','XL','2XL','3XL','4XL','5XL','6XL','7XL','8XL','9XL','10XL','11XL','12XL','13XL','14XL','Panel.Width','Panel.Height'].map((x) => `Space.${x}`),
  ...['S','M','L','XL','Full'].map((x) => `Radius.${x}`),
  ...['1x','2x','3x','4x','Subtle.1','Subtle.2'].map((x) => `Time.${x}`),
  ...['XS','S','M','L','XL','Half'].map((x) => `Height.${x}`),
  ...['Subtle','Light','Medium','High','Disabled','Hover','Pressed'].map((x) => `Opacity.${x}`),
]);
function unknownToken(line) {
  for (const m of line.matchAll(/\['((?:Space|Radius|Time|Height|Opacity)\.[A-Za-z0-9.]+)'\]/g)) {
    if (!KNOWN_TOKENS.has(m[1])) return true;
  }
  return false;
}

// Semantic pair contrast (2026-12-29): Success/Warning/Error/Focus/Active
// Content on its Surface must pass WCAG 4.5 for text. Light Success was
// 3.70 and light Warning 2.73 before the Theme.tsx fix; this rule stops
// the regression in Shade-DS and every vendored copy (theme.ts included).
function lum(hex) {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function semanticContrastViolation(line) {
  const m = line.match(/\b(Success|Warning|Error|Focus|Active)\s*:\s*\{\s*Surface\s*:\s*\{[^}]*?(#[0-9a-fA-F]{6})[^}]*\}\s*,\s*Content\s*:\s*\{[^}]*?(#[0-9a-fA-F]{6})/);
  if (!m) return false;
  const [hi, lo] = [lum(m[2]), lum(m[3])].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05) < 4.5;
}


// Calm Base (Shifat 2026-12-29): Base Surface/Content triples are locked
// to the calm ladder in Shade-DS + every consumer. Light Surface
// #FFFFFF/#F5F5F5/#E9E9E9, Content #171717/#555555/#828282 (Content3
// #828282 = 3.17:1 on Surface3, passes 3:1 border/icon/scrollbar floor;
// old #888888 was 2.92:1). Dark Surface #121212/#1E1E1E/#2B2B2B (even
// perceptual steps; old #333333 was a harsh double jump), Content
// #E0E0E0/#AAAAAA/#777777. Any other Base triple in a token file fails.
const CALM_BASE = {
  Surface: ['#ffffff,#f5f5f5,#e9e9e9', '#121212,#1e1e1e,#2b2b2b'],
  Content: ['#171717,#555555,#828282', '#e0e0e0,#aaaaaa,#777777'],
};
function calmBaseViolation(line) {
  const m = line.match(/\b(Surface|Content)\s*:\s*\{\s*'?1'?\s*:\s*['"](#[0-9a-fA-F]{6})['"]\s*,\s*'?2'?\s*:\s*['"](#[0-9a-fA-F]{6})['"]\s*,\s*'?3'?\s*:\s*['"](#[0-9a-fA-F]{6})['"]/);
  if (!m) return false;
  const triple = [m[2], m[3], m[4]].join(',').toLowerCase();
  return !CALM_BASE[m[1]].includes(triple);
}

const isComment = (line) => /^\s*(\/\/|\*|\/\*)/.test(line);
// Shifat-eye helpers (2026-12-29 "linter acts like me"): spacing/radius/
// motion/type values must come from tokens, never bespoke numbers.
function spacingViolation(line) {
  if (isComment(line)) return false;
  // TSX style props + CSS declarations; 0/1/2 hairlines and resets pass,
  // token/var/template values pass because they do not start with a digit.
  for (const m of line.matchAll(/\b(padding|margin|gap|rowGap|columnGap)(?:Top|Bottom|Left|Right|Block|Inline|-top|-bottom|-left|-right|-block|-inline)?\s*:\s*['"`]?(-?\d+(?:\.\d+)?)(px)?\b/g)) {
    if (Math.abs(+m[2]) > 2) return true;
  }
  // Shorthand string: padding: '12px 24px'
  const sh = line.match(/\b(?:padding|margin)\s*:\s*['"`]([^'"`]+)['"`]/);
  if (sh && /(?:^|\s)-?\d+(?:\.\d+)?px\b/.test(sh[1]) && !/var\(/.test(sh[1])) {
    if (sh[1].split(/\s+/).some((v) => Math.abs(parseFloat(v)) > 2)) return true;
  }
  return false;
}
function radiusViolation(line) {
  if (isComment(line)) return false;
  const m = line.match(/\b(?:borderRadius|border-radius)\s*:\s*['"`]?(\d+(?:\.\d+)?)(px|%)?/);
  return !!m && +m[1] > 2 && m[2] !== '%';
}
function motionTokenViolation(line, f) {
  if (isComment(line) || isToken(f) || /motion\.ts$/.test(f)) return false;
  // Hardcoded transition/animation durations + bespoke easing curves.
  if (/\b(?:transition|animation)\b[^;{}]*\b\d+(?:\.\d+)?(?:ms|s)\b/.test(line) && !/var\(--shade-time/.test(line)) return true;
  if (/cubic-bezier\s*\(/.test(line)) return true;
  // Framer duration numbers (duration: 0 / reduced-motion instant passes).
  const d = line.match(/\bduration\s*:\s*(0?\.\d+|\d+(?:\.\d+)?)\b/);
  if (d && +d[1] > 0 && !/Time\.|time\[/.test(line)) return true;
  return false;
}
const RULES = [
  // 1 zero-fade: opacity/blur must never be animated. Constant opacity is fine.
  { id: 'zero-fade', hint: 'zero fade: morph size/position/scale only, constant opacity',
    test: (line) =>
      /(transition|animation)[^;{}]*\bopacity\b/.test(line) ||
      /\b(initial|animate|exit|whileHover|whileTap)\s*=\s*\{\{[^}]*\bopacity\s*:/.test(line) ||
      /@keyframes[\s\S]*?opacity/.test(line) ||
      /(transition|animation)[^;{}]*\bfilter\b/.test(line) },
  // 2 buttons: auto size, >=48 floor, no fixed height on button surfaces.
  { id: 'buttons-48-auto', hint: 'buttons auto width/height, min 48x48 (Space.5XL), Shade space padding',
    test: (line, f) =>
      (/button/i.test(line) && /\bheight\s*:\s*(?!auto\b|100%|var\(--shade-space-5xl|\d{2,3}px\s*\/\*)/.test(line) && /\bheight\s*:\s*([0-9]+)px/.test(line) && +line.match(/\bheight\s*:\s*([0-9]+)px/)[1] < 48) ||
      (/\bminHeight\s*:\s*([0-9]+)\b/.test(line) && /button/i.test(f) && +line.match(/\bminHeight\s*:\s*([0-9]+)\b/)[1] < 48) },
  { id: 'ripple-soft', hint: 'ripple = soft filled circle, scale-only, no border ring',
    test: (line, f) => /ripple/i.test(f + line) && borderViolation(line) },
  // 3 pill only buttons (Shifat 2026-12-29): Radius.Full is reserved for
  // buttons, plus named exceptions search, toggles, and chat prompt
  // input (2026-12-29). Other inputs/chat rows/badges use
  // Radius.L/M/XL. Circles are not pills: square avatar/dot/disc/thumb
  // elements use 50% (or aria-hidden equal-size spans), never Radius.Full
  // on an elongated surface.
  { id: 'pill', hint: 'pill only buttons + search/toggle/chat-prompt exceptions: other input/rows/badge = Radius.L/M/XL',
    test: (line, f) => !isToken(f) && !/theme-shim/.test(f) && !/(Button|Toggle|StateLayer|RippleLayer)\.tsx$/.test(f) &&
      !/^\s*(\/\/|\*)/.test(line) &&
      /(Radius\.Full|radius-full|9999px)/.test(line) &&
      !/aria-hidden/.test(line) },
  // 4 SL full area + check items are expandable cards.
  { id: 'sl-full-area', hint: 'StateLayer covers full card area (inset:0 / 100%x100%)',
    test: (line) =>
      /(stateLayer|StateLayer|hoverPill|HoverPill)/.test(line) &&
      /\binset\s*:\s*([1-9][0-9]*)/.test(line) },
  { id: 'check-card', hint: 'check items are expandable cards with aria-expanded, not plain button rows',
    test: (line, f) => /check/i.test(f) && /<button\b/.test(line) && !/aria-expanded/.test(line) && !isCanonical(f) },
  // 5 morph layout: Framer Motion native, no jumpcuts.
  { id: 'morph-layout', hint: 'morph layout via Framer Motion layout/LayoutGroup/AnimatePresence; no jumpcuts',
    test: (line) =>
      /transition\s*:\s*all\b/.test(line) ||
      (/transition[^;{}]*\b(max-height|height|width|top|left|margin|padding)\b/.test(line) && !/layout/.test(line)) ||
      (/\b(animate|whileHover|whileTap)\s*=\s*\{\{[^}]*\b(width|height|top|left|margin|padding)\s*:/.test(line) && !/\b(width|height)\s*:\s*('auto'|\"auto\"|0)/.test(line)) ||
      /<AnimatePresence\s+mode=["']sync["']/.test(line) },
  // 6 contrast: Content3 borders only, no opacity-dimmed text, type from tokens.
  { id: 'contrast', hint: 'Content1 primary, Content2 secondary, Content3 borders only; no dimmed text',
    test: (line, f) => !isToken(f) && (
      /\bcolor\s*:\s*[^;{}]*(Content\.?3|content-3|Content3)\b/.test(line) ||
      /(label|text|title)[^;{}]*\bopacity\s*:\s*0\.[0-9]+/i.test(line) ||
      // Wrong-role: Surface is background, never text (inverse badge on
      // Content background on the same line is the sanctioned exception).
      (/\bcolor\s*:[^;{}]*Surface\b/.test(line) && !/background[^;{}]*Content\b/.test(line))) },
  { id: 'semantic-contrast', hint: 'semantic Content on Surface must pass WCAG 4.5 text contrast; darken Content, keep hue/surface',
    test: (line) => semanticContrastViolation(line) },
  { id: 'typography-tokens', hint: 'typography from Theme.tsx tokens, no hardcoded fontSize/fontWeight',
    test: (line, f) => !isToken(f) && !isComment(line) && (
      /\b(fontSize|fontWeight)\s*:\s*([0-9]+|'[0-9]+'|"[0-9]+")/.test(line) ||
      /\bfontFamily\s*:\s*['"]/.test(line) ||
      /\b(lineHeight|letterSpacing)\s*:\s*['"]?[0-9]/.test(line)) },
  // 7 reuse: no bespoke primitives / duplicate canonical components.
  { id: 'reuse', hint: 'reuse Shade-DS components exact; no bespoke button/input/select or duplicate canonical',
    test: (line, f) => !isCanonical(f) && (
      /<(button|input|select|textarea)\b/.test(line) ||
      /\b(function|const|class)\s+(HoverPillRows|StateLayer|RippleLayer|Button)\b/.test(line)) },
  // 8 tokens: no hardcoded color / plain CSS border outside theme.
  { id: 'tokens-color', hint: 'colors from Theme.tsx tokens, no hardcoded hex/rgb/hsl',
    test: (line, f) => !isToken(f) && /(#[0-9a-fA-F]{3,8}\b|\brgba?\s*\(|\bhsla?\s*\()/.test(line) && !/url\(|href|fill\s*=\s*"currentColor"/.test(line) },
  { id: 'tokens-border', hint: 'borders only via Theme getBorder1px/getOutline2px, never plain CSS border',
    test: (line, f) => !isToken(f) && borderViolation(line) },
  { id: 'unknown-token', hint: 'token must exist in Theme.tsx (typo/removed token = error)',
    test: (line, f) => !isToken(f) && unknownToken(line) },
  // 10 one Button (Shifat 2026-12-29): 3 variants Primary/Secondary/
  // Tertiary + Error/Success states only. No extra variants, no bespoke
  // color props; every button color comes from the Button matrix.
  { id: 'one-button', hint: 'one Button pill: variant primary|secondary|tertiary + state error|success; no overrides (customRadius/style/className/transition/motion props)',
    test: (line) => /\b(customFill|customColor|customRadius)\b/.test(line) || /<Button\b[^>]*\b(style|className|transition|whileHover|whileTap|animate)\s*=/.test(line) ||
      /<(SegmentedTab|Toggle|Accordion|Select)\b[^>]*\b(style|className|custom\w*)\s*=/.test(line) ||
      /variant\s*=\s*["'](destructive|outline)["']/.test(line) ||
      /ButtonVariant\s*=/.test(line) && /(destructive|outline)/.test(line) },
  // 11 content-role (Shifat 2026-12-29): Content colors only for
  // scrollbar, border, text, icon — never card/container/surface fills,
  // state/ripple layers, scrims, tracks, dots or control fills.
  { id: 'content-role', hint: 'Content only scrollbar/border/text/icon; surfaces use Surface tokens',
    test: (line, f) => !isToken(f) && (
      /\b(background|backgroundColor|accent-color)\s*:[^,;{}]*\bContent\b/.test(line) ||
      /--shade-scrim[^;{}]*\bContent\b/.test(line) ||
      /<(StateLayer|RippleLayer)\b[^>]*\bcolor=\{[^}]*\bContent\b/.test(line) ||
      /\bactiveColor\s*=\s*[^;{}]*\bContent\b/.test(line)) },
  // 12 calm-base (Shifat 2026-12-29): Base ladder locked calm, see
  // calmBaseViolation. Pairs with content-role: Content paints only
  // scrollbar/border/text/icon, Surface paints containers.
  { id: 'calm-base', hint: 'calm Base locked: light S #FFFFFF/#F5F5F5/#E9E9E9 C #171717/#555555/#828282; dark S #121212/#1E1E1E/#2B2B2B C #E0E0E0/#AAAAAA/#777777',
    test: (line) => calmBaseViolation(line) },

  // 13 tokens-spacing/radius/motion (Shifat: no hardcode, no bespoke
  // values — space/radius/time tokens only, optical first then token).
  { id: 'tokens-spacing', hint: 'spacing from Space tokens (var(--shade-space-*) / Space.*), no bespoke px padding/margin/gap',
    test: (line, f) => !isToken(f) && spacingViolation(line) },
  { id: 'tokens-radius', hint: 'radius from Radius tokens; pill only buttons+exceptions, cards/inputs Radius.L/XL/M',
    test: (line, f) => !isToken(f) && radiusViolation(line) },
  { id: 'tokens-motion', hint: 'motion from Time tokens + shared springs/eases in motion.ts; no bespoke duration/cubic-bezier',
    test: (line, f) => motionTokenViolation(line, f) },
  // 14 named colors / glow / important: calm surfaces, no bespoke paint.
  { id: 'tokens-named-color', hint: 'no named colors; calm Base/semantic tokens only (transparent/currentColor pass)',
    test: (line, f) => !isToken(f) && !isComment(line) &&
      /\b(color|background|backgroundColor|fill|stroke|borderColor)\s*:\s*['"]?(red|blue|green|white|black|gray|grey|orange|purple|pink|yellow|brown|cyan|magenta)\b/.test(line) },
  { id: 'no-glow', hint: 'no glow (success glow removed; pod screen-border + voice beam are the named exceptions)',
    test: (line, f) => !isComment(line) && (/\btextShadow\s*:/.test(line) ||
      (/boxShadow|box-shadow/.test(line) && /\b(rgba?|hsla?)\s*\(/.test(line) && !/rgba\(0,\s*0,\s*0,\s*0\)/.test(line))) },
  { id: 'no-important', hint: 'no !important; fix the component/token, never force the call site',
    test: (line) => /!important/.test(line) &&
      !/font-feature-settings/.test(line) &&
      !/^\s*(animation|transition|scroll-behavior|animation-play-state)\s*:\s*(none|auto|paused)\s*!important/.test(line) },
  // 15 icons are icons, never emoji (unfamiliar icon/word hunt).
  { id: 'no-emoji-icon', hint: 'no emoji as UI icon; reuse the canonical icon set exact',
    test: (line) => !isComment(line) && /[\u{1F000}-\u{1FAFF}\u{2600}-\u{26FF}\u{2B00}-\u{2BFF}]/u.test(line) },
  // 16 bespoke component definitions outside canonical dirs.
  { id: 'bespoke-component', hint: 'reuse canonical component exact; no bespoke Button/Input/Toggle/Accordion/Select/SegmentedTab',
    test: (line, f) => !isCanonical(f) && !isComment(line) &&
      /\b(?:function|const|class)\s+[A-Z]\w*(?:Button|Input|Toggle|Accordion|Select|SegmentedTab)\b/.test(line) &&
      !/\b(?:const|function)\s+(?:RowButton|disclosureToggle)\b/.test(line) },
  // 17 hover = shared StateLayer scale only; never slide on hover.
  { id: 'hover-no-slide', hint: 'hover scale-only constant opacity; no y/x slide, no per-row jump',
    test: (line) => /whileHover\s*=\s*\{\{[^}]*\b[xy]\s*:/.test(line) ||
      /:hover\s*\{[^}]*transform\s*:[^;}]*translate/.test(line) },
  // 18 segmented parity: old perfect tabs, figure-ground vs cards.
  { id: 'segmented-parity', hint: 'segmented old-perfect: Radius.M, track Surface[3] vs card Surface[2], active Surface[1], 48px, no nested variant',
    test: (line, f) => /SegmentedTab\.tsx$/.test(f) && !isComment(line) &&
      (/\bnested\b/.test(line) || /Radius\.Full/.test(line) ||
       /backgroundColor\s*:\s*[^,;{}]*Surface\[2\]/.test(line)) },
  // 19 ignore must carry a reason, like allowlist (no silent escapes).
  { id: 'ignore-reason', hint: 'design-lint-ignore needs a reason: design-lint-ignore: <why> (named exception only)',
    test: (line) => /design-lint-ignore(?!\s*(?::|[a-z-]+\s*:)\s*\S.{9,})/.test(line) },
  // 9 shared pill glide: one free layer, no per-row hover background.
  { id: 'shared-pill-glide', hint: 'one shared pill glides row to row; no per-row hover background/retrigger',
    test: (line, f) => /:hover\s*\{[^}]*background/.test(line) || /hover:bg-/.test(line) ||
      // Canonical components must namespace layoutId per instance (useId /
      // prop), else two instances crossfade/jump (Motion single-mount rule).
      ((isCanonical(f) || /Segmented|Tab\.tsx$/.test(f)) && /layoutId\s*=\s*["'][^"']+["']/.test(line)) },
];

// Zero-fade across lines: the line rules above miss a declaration whose
// value wraps (`transition:\n  opacity ...` — the Starfall panel-scrim
// fade that slipped through, 2026-12-29), motion props whose object
// wraps, and @keyframes bodies. Scan comment-stripped text (comments
// blanked, newlines kept so line numbers stay true); constant opacity
// stays legal — only animated opacity/filter is flagged.
function stripComments(text) {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/\/\/[^\n]*/g, (m) => ' '.repeat(m.length));
}
function multilineZeroFade(text, file, lines, seen) {
  if (allowed('zero-fade', file)) return [];
  const clean = stripComments(text);
  const out = [];
  const report = (index, span) => {
    const line = clean.slice(0, index).split('\n').length;
    const endLine = clean.slice(0, index + span.length).split('\n').length;
    if (seen.has(line)) return;
    for (let i = line; i <= endLine; i++) if (/design-lint-ignore/.test(lines[i - 1] ?? '')) return;
    seen.add(line);
    out.push({ rule: 'zero-fade', file, line, hint: RULES[0].hint, text: (lines[line - 1] ?? '').trim().slice(0, 140) });
  };
  // CSS / style-object transition|animation declaration, value may wrap.
  // `opacity:` with a colon is a sibling prop, not a transition target.
  for (const m of clean.matchAll(/\b(transition|animation)(?:-[a-z]+)?\s*:\s*([^;{}]*)/g)) {
    if (/\b(opacity|filter)\b(?!\s*:)/.test(m[2])) report(m.index, m[0]);
  }
  // Framer Motion props whose object wraps: initial/animate/exit/while*,
  // plus transition={{ opacity: {...} }} per-property timing.
  for (const m of clean.matchAll(/\b(initial|animate|exit|whileHover|whileTap|transition)\s*=\s*\{\{([\s\S]*?)\}\}/g)) {
    if (/\bopacity\s*:/.test(m[2])) report(m.index, m[0]);
  }
  // @keyframes body animating opacity/filter.
  for (const m of clean.matchAll(/@keyframes[^{]*\{(?:[^{}]|\{[^{}]*\})*\}/g)) {
    if (/\b(opacity|filter)\s*:/.test(m[0])) report(m.index, m[0]);
  }
  return out;
}

export function lintText(text, file) {
  const out = [];
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    // A reasoned ignore silences other rules on the line; a bare ignore
    // silences nothing and itself violates ignore-reason.
    const bareIgnore = /design-lint-ignore(?!\s*(?::|[a-z-]+\s*:)\s*\S.{9,})/.test(line);
    if (/design-lint-ignore/.test(line) && !bareIgnore) return;
    for (const r of RULES) {
      if (allowed(r.id, file)) continue;
      if (r.test(line, file)) out.push({ rule: r.id, file, line: i + 1, hint: r.hint, text: line.trim().slice(0, 140) });
    }
  });
  const seen = new Set(out.filter((v) => v.rule === 'zero-fade').map((v) => v.line));
  out.push(...multilineZeroFade(text, file, lines, seen));
  return out.sort((a, b) => a.line - b.line);
}

function fileLevelViolations() {
  const out = [];
  for (const r of required) {
    const p = join(root, r.path);
    const text = existsSync(p) ? readFileSync(p, 'utf8') : '';
    if (!new RegExp(r.pattern).test(text)) {
      out.push({ rule: 'required-pattern', file: r.path, line: 1, hint: `must keep: ${r.reason}`, text: `missing /${r.pattern}/` });
    }
  }
  for (const r of forbidden) {
    const p = join(root, r.path);
    if (!existsSync(p)) continue;
    const lines = readFileSync(p, 'utf8').split('\n');
    lines.forEach((line, i) => {
      if (!/^\s*(\/\/|\*|\/\*)/.test(line) && new RegExp(r.pattern).test(line)) {
        out.push({ rule: 'forbidden-pattern', file: r.path, line: i + 1, hint: `must not return: ${r.reason}`, text: line.trim().slice(0, 140) });
      }
    });
  }
  // Vendored parity: config pins the canonical linter+test hashes, so one
  // repo drifting (BrowserPod old pill rule, 2026-12-29) fails its own CI.
  for (const [key, rel] of [['linterHash', 'scripts/design-lint.mjs'], ['linterTestHash', 'scripts/design-lint.test.mjs']]) {
    if (!cfg[key]) continue;
    const actual = createHash('sha256').update(readFileSync(join(root, rel))).digest('hex');
    if (actual !== cfg[key]) {
      out.push({ rule: 'vendored-parity', file: rel, line: 1, hint: 'linter must stay byte-identical in Shade-DS/Starfall/all pods; re-vendor canonical + update hash everywhere', text: `sha256 ${actual.slice(0, 12)} != pinned ${String(cfg[key]).slice(0, 12)}` });
    }
  }
  // Focus must stay visible: outline:none only where the same file paints
  // a focus ring (focus-visible / getOutline2px / Focus token).
  return out;
}
function focusViolations(files) {
  const out = [];
  for (const f of files) {
    if (allowed('focus-visible', f)) continue;
    const text = readFileSync(join(root, f), 'utf8');
    if (!/outline\s*:\s*['"]?none/.test(text)) continue;
    if (/focus-visible|:focus\b|getOutline2px|getBorder1px|Focus\.Content|focusRing|focus-visible/.test(text)) continue;
    const line = text.split('\n').findIndex((l) => /outline\s*:\s*['"]?none/.test(l)) + 1;
    out.push({ rule: 'focus-visible', file: f, line, hint: 'a11y must: outline none only with a visible focus ring in the same component', text: 'outline: none without focus ring' });
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const files = [...new Set(roots.flatMap((r) => walk(join(root, r))))].sort();
  const violations = [...files.flatMap((f) => lintText(readFileSync(join(root, f), 'utf8'), f)),
    ...fileLevelViolations(), ...focusViolations(files)];
  for (const v of violations) console.error(`${v.file}:${v.line}  [${v.rule}] ${v.hint}\n    ${v.text}`);
  console.log(`design-lint: ${files.length} files, ${violations.length} violation(s), ${allowlist.length} allowlisted (reason required)`);
  process.exit(violations.length ? 1 : 0);
}
