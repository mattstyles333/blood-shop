/** The cart's state machine in the `cart` engine file. It decides; this only carries bytes. */

export type Effect = [string, ...any[]];

export interface Screen {
  /** `[id, quantity, earlier ids, unit, total]`. An amount is text, null (none) or false (checking). */
  lines: [string, number, string[], Amount, Amount][];
  /** `[id, earlier ids, sku, variant, quantity]`. */
  adding: [string, string[], string | null, string | null, number][];
  /** Subtotal, discount, delivery, tax, total, due. */
  sums: Amount[];
  units: number;
}
export type Amount = string | null | false;
/** `[place, id, code, the server's sentence]`. */
export type Said = [string, string, string, string | null];

export interface Frame {
  keep: "same" | "new" | "none";
  saved: boolean;
  effects: Effect[];
  screen: Screen;
  said: Said[];
}

export type Step = (event: unknown[]) => Frame | null;

const ROOM = 1 << 20;

/** Loads the file and gives the machine; rejects when it cannot run here. */
export async function load(url: string, hash: string): Promise<Step> {
  const reply = await fetch(url);
  if (!reply.ok) throw new Error("engine");
  const bytes = await reply.arrayBuffer();
  if (crypto.subtle) {
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
    if (Array.from(digest, (b) => b.toString(16).padStart(2, "0")).join("") !== hash) throw new Error("hash");
  }
  const { instance } = await WebAssembly.instantiate(bytes, {});
  const x = instance.exports as any;
  x.__wasm_call_ctors?.();
  const input: number = x.blood_alloc(ROOM, 8) >>> 0;
  const output: number = x.blood_alloc(ROOM, 8) >>> 0;
  const encode = new TextEncoder();
  const decode = new TextDecoder();
  let state = "";
  let slim = "";
  return (event) => {
    const into = new Uint8Array(x.memory.buffer, input, ROOM);
    const a = encode.encodeInto(state, into).written;
    const b = encode.encodeInto(slim, into.subarray(a)).written;
    const json = JSON.stringify(event);
    const c = encode.encodeInto(json, into.subarray(a + b));
    if (c.read < json.length) return null;
    const n: number = x.bs_step(input, a + b + c.written, a, b, output, ROOM);
    if (n < 0) return null;
    const text = decode.decode(new Uint8Array(x.memory.buffer, output, n));
    const one = text.indexOf("\n");
    if (one < 0) return null;
    const two = text.indexOf("\n", one + 1);
    const frame = JSON.parse(text.slice(two + 1)) as Frame;
    state = text.slice(0, one);
    if (frame.keep !== "same") slim = text.slice(one + 1, two);
    return frame;
  };
}
