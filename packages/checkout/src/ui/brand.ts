/**
 * The store's brand as CSS variables. Two grounds: a dark one for what is bought, a light one for
 * what is typed. A brand with only one of them gets the other from its ink.
 */
import type { Store } from "../core/types.ts";

type Brand = Store["brand"];

/** Relative luminance of `#rgb` or `#rrggbb`; null for any other way of writing a colour. */
function lightness(colour: string): number | null {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(colour.trim())?.[1];
  if (!hex) return null;
  const full = hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex;
  const [r, g, b] = [0, 2, 4].map((at) => {
    const part = parseInt(full.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const contrast = (a: string, b: string) => {
  const x = lightness(a);
  const y = lightness(b);
  return x === null || y === null ? null : (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

/** `wanted` where it can be read on `ground`, else `other`. */
const readable = (wanted: string, ground: string, other: string) => ((contrast(wanted, ground) ?? 21) >= 4.5 ? wanted : other);

/** What the browser draws itself (radio buttons, lists, scroll bars) suits this ground, not the device. */
const scheme = (ground: string) => ((lightness(ground) ?? 1) < 0.2 ? "dark" : "light");

/** The grey of the letter that stands for a product without a picture. */
const LETTER = "#555";

export function variables(brand: Brand): Record<string, string> {
  const darkPaper = (lightness(brand.paper) ?? 1) < 0.2;
  // The light ground and the ink on it.
  const paper = darkPaper ? brand.ink : brand.paper;
  const ink = darkPaper ? brand.paper : brand.ink;
  // The top is the header's ground: dark where the brand has one, else the light one's wash.
  const headIsDark = (lightness(brand.head_bg) ?? 1) < 0.2;
  const top = headIsDark ? brand.head_bg : darkPaper ? brand.paper : brand.head_bg;
  const onTop = headIsDark ? brand.head_ink : darkPaper ? brand.ink : brand.head_ink;
  const picture = brand.picture_bg || brand.wash;
  // Of black and white one always reads.
  const strongest = readable("#000", picture, "#fff");
  // The text of a picture that did not load takes the colour of the text around it, where that reads.
  const onPicture = readable(onTop, picture, readable(ink, picture, strongest));
  const alwaysReads = onPicture === onTop && readable(ink, picture, "") === ink;
  const error = brand.bad_text && !darkPaper ? brand.bad_text : "#a81c14";
  return {
    "--bsc-paper": paper,
    "--bsc-ink": ink,
    "--bsc-scheme": scheme(paper),
    // The shop's own lens form keeps the brand's own ground.
    "--bsc-form": brand.paper,
    "--bsc-form-ink": brand.ink,
    "--bsc-form-scheme": scheme(brand.paper),
    "--bsc-top": top,
    "--bsc-top-ink": onTop,
    "--bsc-top-mark": readable(brand.accent, top, onTop),
    "--bsc-accent": brand.accent,
    "--bsc-on-accent": brand.on_accent,
    "--bsc-picture": picture,
    ...(!alwaysReads && { "--bsc-picture-ink": onPicture }),
    "--bsc-picture-letter": readable(LETTER, picture, strongest),
    // A wallet's button stands out on the ground it is drawn on.
    "--bsc-wallet": (lightness(top) ?? 1) < 0.2 ? "#fff" : "#000",
    "--bsc-wallet-ink": (lightness(top) ?? 1) < 0.2 ? "#000" : "#fff",
    "--bsc-error": readable(error, paper, ink),
    "--bsc-radius": `${brand.radius_px}px`,
    "--bsc-font": brand.font.family,
    "--bsc-head": brand.font_head.family,
    "--bsc-head-weight": String(brand.weight_head),
    "--bsc-head-case": brand.case_head === "uppercase" ? "uppercase" : "none",
  };
}

/** `@font-face` for the brand's own files. A family is quoted as CSS writes it in `family`. */
export function faces(brand: Brand): string {
  return [brand.font, brand.font_head]
    .map((font, at) => {
      const name = font.family.split(",")[0]!.trim().replace(/^['"]|['"]$/g, "");
      if (!font.url || /["\\<>{}]/.test(name) || /["\\<>\s]/.test(font.url)) return "";
      return `@font-face{font-family:"${name}";src:url("${font.url}");font-weight:${at ? brand.weight_head : "100 900"};font-display:swap}`;
    })
    .join("");
}
