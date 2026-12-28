"use client";

/** The widths the shop server makes of a picture, where the picture is wider. */
const WIDTHS = [320, 640, 960, 1280, 1920];

/** `next/image` asks the shop server for a smaller picture instead of resizing here. */
export default function shopImage({ src, width }: { src: string; width: number }) {
  if (!src.includes("/media/")) return src;
  const url = new URL(src);
  const original = Number(url.hash.slice(3));
  url.hash = "";
  const made = WIDTHS.find((each) => each >= width && each < original);
  return made ? `${url.href}/${made}` : url.href;
}
