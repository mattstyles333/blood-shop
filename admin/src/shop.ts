// The store's own lists (storefronts, markets) and the names people read for codes.
import { all } from './api.ts';
import { h, type Child } from './dom.ts';
import type { Line } from './types.ts';
import { shown } from './ui.ts';

export interface Market { code: string; name: string; currency: string; is_default: boolean; currencies?: { currency: string }[] }
export const shop: { storefronts: { code: string; name: string; locales?: string[] }[]; markets: Market[] } = { storefronts: [], markets: [] };

export async function loadShop(): Promise<void> {
  const [storefronts, markets] = await Promise.all([
    all<(typeof shop.storefronts)[number]>('/v1/admin/storefronts', {}, 200),
    all<Market>('/v1/admin/markets', {}, 200),
  ]);
  shop.storefronts = storefronts.rows;
  shop.markets = markets.rows;
}

export const marketName = (code: string): string => shop.markets.find((m) => m.code === code)?.name ?? code;
export const marketCurrency = (code: string): string => shop.markets.find((m) => m.code === code)?.currency ?? '';
export const currencies = (): string[] => [...new Set(shop.markets.flatMap((m) => [m.currency, ...(m.currencies ?? []).map((c) => c.currency)]))];
/** The currency to read an amount in where nothing names one. */
export const homeCurrency = (): string => (shop.markets.find((m) => m.is_default) ?? shop.markets[0])?.currency ?? '';

const regions = new Intl.DisplayNames(['en-GB'], { type: 'region' });
export const country = (code: string): string => (/^[A-Z]{2}$/.test(code) ? regions.of(code) : undefined) ?? code;

/** The product and its variant; a variant called like its product is said once. */
export const titleOf = (line: Line): string => [line.title, line.variant_title === line.title ? '' : line.variant_title].filter(Boolean).join(', ');

/** What a line comes to, as the server states it: before tax where the market's prices are without tax. */
export function lineAmount(line: Line, taxIncluded: boolean): Child {
  if (taxIncluded) return shown(line.total);
  return [shown(line.subtotal), line.discount?.amount ? h('small', {}, `Discount ${shown(line.discount)}`) : null];
}
