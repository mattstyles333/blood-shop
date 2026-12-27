/** `packages/web/host.js`, the one browser host (docs/web.md). `host.js` here is a link to it. */
export interface Part {
  /** The tag says something else now. */
  attrs(): void;
  ready(): Promise<void>;
  get(name: string): any;
  /** Presses on the page that match are the app's, as `config.outside`. */
  outside(selector: string): void;
  on(event: string, fn: (detail: any) => void): () => void;
  /** The methods named in `calls`. */
  [call: string]: any;
}
export declare function face(family: string, url: string): void;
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
  /** Drawn when the app cannot be had and nothing is drawn yet. */
  blank?: string;
  /** Attributes of the tag the app is told at the start. */
  observed?: string[];
  /** Attributes any element of the page may say, told with the tag's own. */
  page?: string[];
  /** A press or a call that wasm cannot take; the address to go to, if any. */
  lost?: (more: { href?: string } | undefined, host?: Element) => string | undefined;
}): Part;
/** One app for each element of `tag`; `start` is told its attributes. */
export declare function each(
  config: Omit<Parameters<typeof start>[0], "calls"> & {
    observed?: string[];
    first?: (element: Element) => Promise<string>;
  },
): void;
