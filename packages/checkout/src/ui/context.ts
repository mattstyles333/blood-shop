/** The parts a site may replace (`components`), and what the whole page shares. */
import { createContext, useContext } from "react";
import type { Choice } from "./parts/choice.tsx";
import type { Field, Select } from "./parts/field.tsx";
import type { LineExtra, Lines } from "./parts/lines.tsx";
import type { Money } from "./parts/money.tsx";
import type { Notice } from "./parts/notice.tsx";
import type { PayBar } from "./parts/paybar.tsx";
import type { Sheet } from "./parts/sheet.tsx";
import type { Wallets } from "./parts/wallets.tsx";

export interface Parts {
  Field: typeof Field;
  Select: typeof Select;
  Choice: typeof Choice;
  Money: typeof Money;
  Lines: typeof Lines;
  LineExtra: typeof LineExtra;
  Notice: typeof Notice;
  Sheet: typeof Sheet;
  PayBar: typeof PayBar;
  Wallets: typeof Wallets;
}

export const PartsContext = createContext<Parts | null>(null);

export function useParts(): Parts {
  const parts = useContext(PartsContext);
  if (!parts) throw new Error("Put this inside <BloodShop>.");
  return parts;
}
