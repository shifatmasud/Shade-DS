#!/usr/bin/env node
// Fixture self-test for canonical design-lint.mjs — pass + fail per rule.
import { lintText } from './design-lint.mjs';
const cases = [
  // [rule, file, badLine, goodLine]
  ['zero-fade', 'src/App.tsx', "transition: opacity 300ms", "transition: transform 300ms"],
  // Wrapped declarations/props must not evade zero-fade (panel-scrim, 2026-12-29).
  ['zero-fade', 'src/styles.css', ".scrim {\n  transition:\n    opacity 300ms ease,\n    visibility 0s;\n}", ".scrim {\n  transition:\n    transform 300ms ease,\n    visibility 0s;\n}"],
  ['zero-fade', 'src/App.tsx', "<motion.div\n  initial={{\n    opacity: 0,\n  }}\n/>", "<motion.div\n  initial={{\n    scale: 0.98,\n  }}\n/>"],
  ['zero-fade', 'src/styles.css', "@keyframes dim {\n  from { opacity: 0; }\n  to { opacity: 1; }\n}", "@keyframes dim {\n  from { transform: scaleX(0); }\n  to { transform: scaleX(1); }\n}"],
  // Constant opacity beside a transform transition stays legal.
  ['zero-fade', 'src/App.tsx', "style={{ transition: 'opacity 300ms', opacity: 1 }}", "style={{\n  transition: 'transform 300ms',\n  opacity: 1,\n}}"],
  ['buttons-48-auto', 'src/Button.tsx', "minHeight: 32", "minHeight: Space['5XL']"],
  ['ripple-soft', 'src/RippleLayer.tsx', "borderWidth: 2", "transform: scale(1)"],
  ['pill', 'src/Search.tsx', "search borderRadius: Radius.L", "search borderRadius: Radius.Full"],
  ['sl-full-area', 'src/Card.tsx', "stateLayer inset: 4", "stateLayer inset: 0"],
  ['check-card', 'src/CheckRow.tsx', "<button onClick={toggle}>", "<div aria-expanded={open}>"],
  ['morph-layout', 'src/Accordion.tsx', "transition: max-height 300ms", "<motion.div layout>"],
  ['contrast', 'src/Label.tsx', "color: Content3", "color: Content1"],
  ['typography-tokens', 'src/Label.tsx', "fontSize: 14", "fontSize: Type.LabelL.size"],
  ['reuse', 'src/Page.tsx', "<button>Save</button>", "<Button>Save</Button>"],
  ['tokens-color', 'src/Page.tsx', "color: '#ff0000'", "color: Content1"],
  ['tokens-border', 'src/Page.tsx', "border: 1px solid red", "border: none"],
  ['shared-pill-glide', 'src/List.css', ".row:hover { background: blue }", ".row { background: transparent }"],
  ['tokens-border', 'src/Page.tsx', "border: '0px solid red'", "border: 'none'"],
  ['tokens-border', 'src/Page.tsx', 'borderWidth: 2', 'borderWidth: 0'],
  ['tokens-border', 'src/Page.tsx', "outline: '1px solid red'", "outline: 'none'"],
  ['tokens-border', 'src/Page.tsx', 'border-top: 1px solid red', 'border: none'],
  ['ripple-soft', 'src/RippleLayer.tsx', "border: '2px solid red'", "border: 'none'"],
  ['reuse', 'src/Page.tsx', '<textarea />', '<TextArea />'],
  ['contrast', 'src/Label.tsx', 'color: theme.Color.Base.Surface[1]', 'color: theme.Color.Base.Content[1]'],
  ['unknown-token', 'src/Page.tsx', "theme.space['Space.99XL']", "theme.space['Space.5XL']"],
  ['morph-layout', 'src/Page.tsx', 'animate={{ width: 200 }}', "animate={{ height: 'auto' }}"],
  ['shared-pill-glide', 'src/components/core/SegmentedTab.tsx', 'layoutId="active"', 'layoutId={`active-${instanceId}`}'],
  ['semantic-contrast', 'Theme.tsx', "Warning: { Surface: { '1': '#FFF8E1' }, Content: { '1': '#E67C00' } }", "Warning: { Surface: { '1': '#FFF8E1' }, Content: { '1': '#935200' } }"],
  ['semantic-contrast', 'src/theme.ts', 'Success: { Surface: { 1: "#E6F4EA" }, Content: { 1: "#1E8E3E" } }', 'Success: { Surface: { 1: "#E6F4EA" }, Content: { 1: "#137333" } }'],
];
let fail = 0;
for (const [rule, file, bad, good] of cases) {
  const badHits = lintText(bad, file).filter((v) => v.rule === rule);
  const goodHits = lintText(good, file).filter((v) => v.rule === rule);
  if (!badHits.length) { console.error(`FAIL ${rule}: bad fixture not caught: ${bad}`); fail++; }
  if (goodHits.length) { console.error(`FAIL ${rule}: good fixture flagged: ${good}`); fail++; }
}
console.log(`design-lint.test: ${cases.length} rules, ${fail} failure(s)`);
process.exit(fail ? 1 : 0);
