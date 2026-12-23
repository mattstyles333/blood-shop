import { boot } from "./index.ts";
boot(document.querySelector<HTMLScriptElement>(`script[src="${import.meta.url}"]`) ?? undefined);
