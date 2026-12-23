/** `packages/web/host.js`, the one browser host (docs/web.md). `host.js` here is a link to it. */
export interface Part {
  ready(): Promise<void>;
  get(name: string): any;
  on(event: string, fn: (detail: any) => void): () => void;
  /** The methods named in `calls`. */
  [call: string]: any;
}
export declare function start(config: {
  prefix: string;
  tag: string;
  wasm?: string;
  hash?: string;
  file?: () => Promise<[string, string]>;
  start?: unknown;
  css?: string;
  outside?: string;
  calls?: string[];
  slots?: string[];
  adapters?: Record<string, (data: any, tell: (result: unknown) => void, box: Element | null) => void>;
  lost?: (element: { href?: string }, host?: Element) => string | undefined;
}): Part;
/** One app for each element of `tag`; `start` is told its attributes. */
export declare function each(
  config: Omit<Parameters<typeof start>[0], "calls"> & {
    observed?: string[];
    first?: (element: Element) => Promise<string>;
  },
): void;
