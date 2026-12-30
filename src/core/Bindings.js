// Configurable keybindings — defaults + user overrides persisted in settings.
// A binding is one action → the list of codes that trigger it.

export const BINDING_DEFS = [
  { id: 'moveForward',  label: 'Move forward',      codes: ['KeyW', 'ArrowUp'] },
  { id: 'moveBack',     label: 'Move backward',     codes: ['KeyS', 'ArrowDown'] },
  { id: 'moveLeft',     label: 'Move left',         codes: ['KeyA', 'ArrowLeft'] },
  { id: 'moveRight',    label: 'Move right',        codes: ['KeyD', 'ArrowRight'] },
  { id: 'jump',         label: 'Jump',              codes: ['Space'] },
  { id: 'sprint',       label: 'Sprint',            codes: ['ShiftLeft', 'ShiftRight'] },
  { id: 'crouch',       label: 'Crouch',            codes: ['ControlLeft', 'ControlRight'] },
  { id: 'interact',     label: 'Interact / use',    codes: ['KeyE'] },
  { id: 'inventory',    label: 'Inventory',         codes: ['KeyI'] },
  { id: 'crafting',     label: 'Crafting',          codes: ['KeyC'] },
  { id: 'building',     label: 'Building',          codes: ['KeyB'] },
  { id: 'quests',       label: 'Quests',            codes: ['KeyQ'] },
  { id: 'map',          label: 'Map',               codes: ['KeyM'] },
  { id: 'camera',       label: 'Toggle first/third person', codes: ['KeyF'] },
  { id: 'pause',        label: 'Pause menu',        codes: ['Escape'] },
  { id: 'help',         label: 'Help',              codes: ['KeyH'] },
  { id: 'ghostRotate',  label: 'Rotate building ghost', codes: ['KeyR'] },
  { id: 'saveSlots',    label: 'Save slots',        codes: ['KeyP'] },
];

export const BINDING_MAP = Object.fromEntries(BINDING_DEFS.map(d => [d.id, d]));

const KEY_LABELS = {
  Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'Shift', ControlLeft: 'Ctrl', ControlRight: 'Ctrl',
  AltLeft: 'Alt', AltRight: 'Alt', Escape: 'Esc', Enter: 'Enter', Tab: 'Tab', CapsLock: 'Caps',
  Backspace: 'Backspace', Delete: 'Delete', Insert: 'Insert', Home: 'Home', End: 'End',
  PageUp: 'PgUp', PageDown: 'PgDn', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
  Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']',
  Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/',
};

export function keyLabel(code) {
  if (KEY_LABELS[code]) return KEY_LABELS[code];
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return 'Num ' + code.slice(5);
  if (code.startsWith('F') && /^F\d+$/.test(code)) return code;
  return code.replace(/^Key/, '');
}

// Resolve the stored overrides with the defaults. Returns a plain object
// { actionId: [codes] } with every action present.
export function resolveBindings(stored) {
  const out = {};
  for (const def of BINDING_DEFS) {
    const storedCodes = stored?.[def.id];
    out[def.id] = Array.isArray(storedCodes) && storedCodes.length ? storedCodes : def.codes;
  }
  return out;
}

// Which action (if any) triggers on this code? First match in definition order.
export function actionForCode(resolved, code) {
  for (const def of BINDING_DEFS) {
    if ((resolved[def.id] ?? def.codes).includes(code)) return def.id;
  }
  return null;
}

// A formatted, human-readable line of bindings for the settings/help footers.
export function formatCodeList(codes) {
  return codes.map(keyLabel).join(' / ');
}
