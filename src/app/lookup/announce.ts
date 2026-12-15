import type { Lookup } from '@/content/types';
import type { LookupState } from './use-lookup';

const fill = (template: string, name: string) => template.split('{name}').join(name);

/**
 * The few words the page's polite status line says for each lookup state, so a screen reader hears that an answer
 * arrived without the whole card being read twice: "Checking alice.podu.dev…", then "alice.podu.dev: Live", the free
 * sentence, or "<address>: <the check's message>". Errors say nothing here: their own alert speaks.
 */
export function announcement(state: LookupState, name: string, L: Lookup, checking: string): string {
  const R = L.result;
  switch (state.kind) {
    case 'loading':
      return fill(checking, name);
    case 'pod':
      return `${state.pod.name}${L.suffix}: ${L.statusLabels[R.chip[state.pod.status]]}`;
    case 'check': {
      const { check } = state;
      if (check.status === 'free') return fill(R.free.empty, state.name);
      if (check.status === 'invalid') return check.message ?? '';
      return check.message ? `${state.name}${L.suffix}: ${check.message}` : `${state.name}${L.suffix}`;
    }
    default:
      return '';
  }
}
