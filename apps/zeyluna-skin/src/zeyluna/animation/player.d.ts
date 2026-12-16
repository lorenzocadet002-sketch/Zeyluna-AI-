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
  options?: Record<string, unknown>,
): ZeylunaBotHandle;
