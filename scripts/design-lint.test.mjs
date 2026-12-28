#!/usr/bin/env node
// Fixture self-test for canonical design-lint.mjs — pass + fail per rule.
import { lintText } from './design-lint.mjs';
const cases = [
  // [rule, file, badLine, goodLine]
  ['zero-fade', 'src/App.tsx', "transition: opacity 300ms", "transition: transform 300ms"],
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
