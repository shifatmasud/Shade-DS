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
  ['pill', 'src/Input.tsx', "input borderRadius: Radius.Full", "input borderRadius: Radius.L"],
  // Pill exceptions: Toggle.tsx + chat-prompt composer (ignore-tagged).
  ['pill', 'src/ChatRow.tsx', "row borderRadius: theme.radius['Radius.Full']", "row borderRadius: theme.radius['Radius.L']"],
  ['pill', 'src/styles.css', ".composer { border-radius: var(--shade-radius-full); }", ".composer { border-radius: var(--shade-radius-full); } /* design-lint-ignore: chat prompt pill exception */"],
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
  ['one-button', 'src/Page.tsx', '<Button variant="destructive" />', '<Button variant="primary" state="error" />'],
  ['one-button', 'src/Page.tsx', '<Button customFill={x} />', '<Button variant="secondary" />'],
  ['one-button', 'src/Page.tsx', '<Button customRadius={8} />', '<Button variant="primary" />'],
  ['one-button', 'src/Page.tsx', '<Button style={{ width: 10 }} />', '<Button fullWidth />'],
  ['content-role', 'src/Card.tsx', 'background: p.Base.Content[1]', 'background: p.Base.Surface[2]'],
  ['content-role', 'src/Card.tsx', 'background: p.Success.Content[1], color: p.Base.Surface[1]', 'background: p.Success.Surface[1], color: p.Success.Content[1]'],
  ['calm-base', 'src/theme.ts', 'Content: { 1: "#171717", 2: "#555555", 3: "#888888" }', 'Content: { 1: "#171717", 2: "#555555", 3: "#828282" }'],
  ['calm-base', 'Theme.tsx', "Surface: { '1': '#121212', '2': '#1E1E1E', '3': '#333333' }", "Surface: { '1': '#121212', '2': '#1E1E1E', '3': '#2B2B2B' }"],
  ['calm-base', 'src/theme.ts', 'Surface: { 1: "#FFFFFF", 2: "#F5F5F5", 3: "#EEEEEE" }', 'Surface: { 1: "#FFFFFF", 2: "#F5F5F5", 3: "#E9E9E9" }'],
  ['tokens-spacing', 'src/Page.tsx', "padding: '12px 24px'", "padding: theme.space['Space.M']"],
  ['tokens-spacing', 'src/Page.tsx', 'marginTop: 16', 'marginTop: S.L'],
  ['tokens-spacing', 'src/styles.css', '.card { padding: 16px; }', '.card { padding: var(--shade-space-l); }'],
  ['tokens-radius', 'src/Card.tsx', 'borderRadius: 12', "borderRadius: theme.radius['Radius.L']"],
  ['tokens-motion', 'src/Page.tsx', "transition: 'transform 300ms ease'", "transition: 'transform var(--shade-time-3x) ease'"],
  ['tokens-motion', 'src/Page.tsx', 'transition={{ duration: 0.45 }}', "transition={{ duration: shadeTokens.Time['3x'] / 1000 }}"],
  ['tokens-motion', 'src/Page.tsx', "ease: 'cubic-bezier(0.2, 0, 0, 1)'", 'ease: easeOut'],
  ['tokens-named-color', 'src/Page.tsx', "color: 'red'", 'color: p.Error.Content[1]'],
  ['no-glow', 'src/Page.tsx', "boxShadow: '0 0 24px rgba(0,200,0,0.5)'", "boxShadow: theme.border.getBorder1px(c).boxShadow"],
  ['no-important', 'src/styles.css', '.x { display: none !important; }', '.x { display: none; }'],
  ['no-emoji-icon', 'src/Page.tsx', '<span>\u{1F600}</span>', '<span><CheckIcon /></span>'],
  ['bespoke-component', 'src/Page.tsx', 'const SaveButton = () => null', 'const Save = () => <Button />'],
  ['hover-no-slide', 'src/Page.tsx', 'whileHover={{ y: -2 }}', 'whileHover={{ scale: 1.02 }}'],
  ['segmented-parity', 'src/components/core/SegmentedTab.tsx', "variant: 'nested'", "backgroundColor: theme.Color.Base.Surface[3]"],
  ['segmented-parity', 'src/components/core/SegmentedTab.tsx', 'backgroundColor: theme.Color.Base.Surface[2]', 'backgroundColor: theme.Color.Base.Surface[3]'],
  ['ignore-reason', 'src/styles.css', '.x { border-radius: 9999px; } /* design-lint-ignore */', '.x { border-radius: 9999px; } /* design-lint-ignore: search pill exception */'],
  ['one-button', 'src/Page.tsx', '<Toggle style={{ width: 10 }} />', '<Toggle checked={on} />'],
  ['typography-tokens', 'src/Page.tsx', "fontFamily: 'Inter'", 'fontFamily: shadeFonts.Readable'],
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
