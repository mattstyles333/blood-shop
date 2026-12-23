// The fields the hand-made screens read. The server's own shapes are in /openapi.json.
import type { Money } from './ui.ts';

export interface Row { id: string; number: string | null; email: string; status: string; payment_status: string; fulfilment_status: string; hold: string | null; currency: string; total: number; created_at: string }
export interface Address { first_name: string; last_name: string; company: string | null; line1: string; line2: string | null; city: string; region: string | null; postcode: string | null; country: string; phone: string | null }
export interface SummaryRow { step: string; label: string; value: string | null; private: boolean; deferred: boolean }
export interface Line {
  id: string; sku: string | null; title: string; variant_title: string | null; options: { label: string; value: string }[];
  quantity: number; unit: Money | null; total: Money | null; subtotal: Money | null; discount: Money | null; reference: string | null; shipped: number | null; returned: number | null;
  configuration: { summary: SummaryRow[]; price_lines: { label: string; amount: Money | null; included: boolean }[]; confirm_pd: string[] } | null;
}
export interface Step {
  id: string; label: string; help: string; kind: 'choice' | 'multi_choice' | 'text' | 'form' | 'file'; max_length: number;
  options: { id: string; label: string }[];
  fields: { id: string; label: string; help: string; kind: 'number' | 'choice' | 'text'; required: boolean; options: { id: string; label: string }[] }[];
}
export interface Need { code: string; message: string; field: string | null; line_id: string | null; operation: string; status: string; input: Step | null }
export interface Totals { subtotal: Money | null; discount: Money | null; shipping: Money | null; tax: Money | null; total: Money | null; due: Money | null }
export interface Order {
  id: string; number: string | null; status: string; cancel_reason: string | null; payment_status: string; fulfilment_status: string;
  being_checked: boolean; created_at: string; placed_at: string | null; payment_due_at: string | null; terms_due_at: string | null;
  completed_at: string | null; cancelled_at: string | null; market: string; currency: string; email: string; phone: string | null;
  company: { id: string; name: string } | null; po_number: string | null; note: string | null;
  shipping_address: Address | null; billing_address: Address | null; shipping_option: { name: string; code: string } | null;
  lines: Line[]; totals: Totals; tax_included: boolean;
  shipments: { carrier: string | null; tracking_number: string | null; tracking_url: string | null; shipped_at: string; lines: { line_id: string; quantity: number }[] }[];
  returns: { id: string; status: string; lines: { line_id: string; quantity: number }[] }[];
  intakes: { line_id: string; status: string; instructions: string; carrier: string | null; tracking_number: string | null; received_at: string | null }[];
  needs: Need[];
}
export interface StaffOrder {
  order: Order; hold: string | null; captured: number; owed: number; refund_due: number; given_off: number;
  lines: { line_id: string; quantity: number; shipped: number; cancelled: number }[];
  payments: { id: string; provider: string; status: string; amount: number; captured: number | null; currency: string; late: boolean }[];
  refunds: { id: string; payment_id: string; amount: number; status: string; by_hand: boolean }[];
  notes: { note: string; created_at: string }[];
}
