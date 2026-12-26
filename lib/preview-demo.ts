/**
 * A preview demo: a short script a drawn pointer acts out on the live components, after designme.dev. It sits in an
 * example file as a comment and is not shown in the code panel:
 *
 *   <!-- demo
 *   tap sp-switch >>> [role=switch]
 *   beat 2
 *   type sp-input >>> input :: ada@example.com
 *   key :: ArrowDown
 *   -->
 *
 * One step per line. A target is a CSS selector run inside the preview; ` >>> ` steps into the shadow root of the
 * element matched so far, so `sp-select >>> [part=trigger]` reaches a part. `::` separates a step's argument.
 *
 *   point <target>            glide to it and rest there, as a hover (tooltips and hover cards open)
 *   tap <target>              glide, press and release: pointer events and a click, as a person would
 *   click <target>            glide and call click() only, for controls that open on pointerdown and close on click
 *   focus <target>            move focus without scrolling the page
 *   type <target> :: text     type into a field one letter at a time
 *   key [<target>] :: Key     press a key on the target, or on whatever has focus
 *   set <target> :: prop = json   set a property, for state a person cannot reach by pointer (open, value)
 *   call <target> :: method(json, ...)   call a method, for live events such as push() on a feed; a dotted path
 *                             reaches a property's method: `call sp-toaster :: toaster.success("Saved")`
 *   until <target>            wait, up to three seconds, until the target exists and is visible
 *   beat [n]                  wait n half-second beats (default 1)
 *   away                      leave: the pointer fades and any hover ends
 */
export type DemoStep =
  | { op: 'point' | 'tap' | 'click' | 'focus' | 'until'; target: string }
  | { op: 'type'; target: string; text: string }
  | { op: 'key'; target?: string; key: string }
  | { op: 'set'; target: string; prop: string; value: unknown }
  | { op: 'call'; target: string; method: string; args: unknown[] }
  | { op: 'beat'; n: number }
  | { op: 'away' };

const TARGETED = new Set(['point', 'tap', 'click', 'focus', 'until']);

/** Parses one demo block. Throws with the line when a step is not understood, so a typo fails the build. */
export function parseDemo(source: string, where = 'demo'): DemoStep[] {
  const steps: DemoStep[] = [];
  source.split('\n').forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith('#')) return;
    const fail = (why: string): never => {
      throw new Error(`${where}, demo line ${i + 1} "${line}": ${why}`);
    };
    const [, op, rest = ''] = line.match(/^([a-z]+)\s*(.*)$/) ?? fail('expected a step name');
    // `:: arg` may follow a target or stand alone (`key :: Escape` presses Escape on whatever has focus).
    const sep = rest.startsWith(':: ') ? 0 : rest.indexOf(' :: ');
    const [head, arg] = sep >= 0 ? [rest.slice(0, sep).trim(), rest.slice(sep + (sep === 0 ? 3 : 4))] : [rest.trim(), undefined];
    if (TARGETED.has(op)) {
      if (!head || arg !== undefined) fail(`${op} takes one target`);
      steps.push({ op: op as 'point', target: head });
    } else if (op === 'type') {
      if (!head || arg === undefined) fail('type takes a target, then :: and the text');
      steps.push({ op, target: head, text: arg as string });
    } else if (op === 'key') {
      const key = arg ?? fail('key takes :: and a key name, such as ArrowDown');
      steps.push({ op, key: key.trim(), ...(head ? { target: head } : {}) });
    } else if (op === 'set') {
      const m = arg?.match(/^([A-Za-z_$][\w$]*)\s*=\s*(.+)$/) ?? fail('set takes a target, then :: prop = json');
      if (!head) fail('set takes a target');
      let value: unknown;
      try {
        value = JSON.parse(m[2]);
      } catch {
        fail(`${m[2]} is not JSON`);
      }
      steps.push({ op, target: head, prop: m[1], value });
    } else if (op === 'call') {
      const m = arg?.match(/^([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\((.*)\)$/) ?? fail('call takes a target, then :: method(json, ...)');
      if (!head) fail('call takes a target');
      let args: unknown[] = [];
      try {
        args = JSON.parse(`[${m[2]}]`) as unknown[];
      } catch {
        fail(`the arguments ${m[2]} are not JSON`);
      }
      steps.push({ op, target: head, method: m[1], args });
    } else if (op === 'beat') {
      const n = rest ? Number(rest) : 1;
      if (!(n > 0 && n <= 20)) fail('beat takes a number of half-second beats from 0 to 20');
      steps.push({ op, n });
    } else if (op === 'away') {
      if (rest) fail('away takes nothing');
      steps.push({ op });
    } else {
      fail(`unknown step "${op}"`);
    }
  });
  if (steps.length && !steps.some(s => s.op === 'point' || s.op === 'tap' || s.op === 'click' || s.op === 'type')) {
    throw new Error(`${where}: a demo needs at least one step the pointer acts out (point, tap, click or type)`);
  }
  return steps;
}
