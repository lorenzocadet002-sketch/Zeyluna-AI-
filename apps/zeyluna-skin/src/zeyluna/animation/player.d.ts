/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */
export interface ZeylunaBotHandle {
  ready: Promise<void>;
  readonly state: string;
  setState(state: string): void;
  setExpression(name: string, options?: { throughBlink?: boolean }): void;
  blink(): void;
  poke(kind?: string, turns?: number): void;
  destroy(): void;
}
export function createZeylunaBot(
  container: HTMLElement,
  options?: Record<string, unknown>
): ZeylunaBotHandle;
