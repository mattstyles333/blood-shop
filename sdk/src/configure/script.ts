import { boot } from "./index.ts";
// Compared as resolved addresses, so that `src="/configure.js"` is found too.
boot([...document.querySelectorAll<HTMLScriptElement>("script[src]")].find((each) => each.src === import.meta.url));
