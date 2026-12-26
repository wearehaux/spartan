'use client';

import { useId, useRef, useSyncExternalStore } from 'react';
import { Check, ChevronsUpDown, Package } from 'lucide-react';
import library from '@iroshandezilva/spartan-components/package.json';
import { CopyButton } from './code-block';

const MANAGERS = { pnpm: 'pnpm add', npm: 'npm install', Yarn: 'yarn add', Bun: 'bun add' } as const;
type Manager = keyof typeof MANAGERS;
const KEY = 'sp-docs-package-manager';

const listeners = new Set<() => void>();
let current: Manager | undefined;
const read = (): Manager => {
  if (current) return current;
  try {
    const saved = localStorage.getItem(KEY) ?? '';
    current = saved in MANAGERS ? (saved as Manager) : 'pnpm';
  } catch {
    current = 'pnpm';
  }
  return current;
};
const write = (m: Manager) => {
  current = m;
  try {
    localStorage.setItem(KEY, m);
  } catch {
    /* storage blocked: the choice applies for this visit */
  }
  listeners.forEach(fn => fn());
};
const subscribe = (fn: () => void) => (listeners.add(fn), () => void listeners.delete(fn));

const prompt = (command: string) =>
  `Add the Spartan design system to this project. Run \`${command}\`. Import '${library.name}/tokens.css' once at the root of the app, then import each component where it is used, for example '${library.name}/button'. The components are Web Components, so use them as HTML tags such as <sp-button>.`;

/** The install command with a menu for the package manager, remembered per reader, and a ready prompt for an AI agent. */
export function InstallControl() {
  const manager = useSyncExternalStore(subscribe, read, () => 'pnpm' as Manager);
  const id = useId();
  const menu = useRef<HTMLDivElement>(null);
  const command = `${MANAGERS[manager]} ${library.name}`;
  return (
    <div className="sp-install">
      <button type="button" className="sp-install-menu" popoverTarget={id} aria-label={`Package manager: ${manager}. Change`}>
        <Package aria-hidden />
        <ChevronsUpDown aria-hidden />
      </button>
      <code>{command}</code>
      <CopyButton label="Copy the install command" text={command} />
      <div ref={menu} id={id} popover="auto" className="sp-install-panel">
        <p id={`${id}-title`}>Package manager</p>
        <div role="group" aria-labelledby={`${id}-title`}>
          {(Object.keys(MANAGERS) as Manager[]).map(m => (
            <button
              key={m}
              type="button"
              aria-pressed={m === manager}
              onClick={() => {
                write(m);
                menu.current?.hidePopover();
              }}
            >
              {m}
              {m === manager ? <Check aria-hidden /> : null}
            </button>
          ))}
        </div>
        <p>AI prompt</p>
        <CopyButton className="sp-install-prompt" label="Copy install prompt" text={() => prompt(command)}>
          Copy install prompt
        </CopyButton>
        <small>The package is not on npm yet.</small>
      </div>
    </div>
  );
}
