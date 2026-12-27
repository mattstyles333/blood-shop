# Setting tax up

Field by field: `GET /openapi.json`. A secret key's `GET /llms.txt` has two whole examples.

| What | Calls | What it is for |
|---|---|---|
| Tax class | `/v1/admin/tax_classes` | A kind of goods taxed alike. Products name one in `tax_class`. A code gets its record when first used; one in use cannot be deleted. |
| Tax rate | `/v1/admin/tax_rates` | What a class pays in a country or region: the rate, the taxed share, what the rest is, and the names inside it. |
| Registration | `/v1/admin/tax_registrations` | Where the shop is registered. Invoices print the number; no amount changes. |
| Known rates | `/v1/admin/tax_presets` | Standard and reduced rates with their official source. `apply` writes ordinary rate rows. |
| Try-out | `POST /v1/admin/tax/calculate` | The parts of one amount, worked out as a basket does. |

`GET /v1/admin/checkup` names a market's country without rates, goods whose class has no rate
where tax is charged, rates for a class nobody uses, and tax charged without a registration.

The console's **Tax** page (`/admin`) does all of this without the API: the rows, a country from
the known rates, the taxed share, the classes, the registrations and the try-out. Someone who may
only `read` sees it and can try amounts.

## Known rates

They live in `src/tax/presets.blood`, each with its source and the day it was read. Change one only
after reading it at the official source again. They are never applied by themselves, and a shop's
rows always win unless `apply` is sent `"replace": true`. Which goods take a reduced rate, and any
exemption, is for the shop and its tax office to decide.

## A part of a product taxed differently

A configurator document may say `"tax_class"` at its top, and any choice option may say its own.
The first covers everything the document adds to the product's price (options, fees, price tables);
an option's overrides it for that option and its `price_when`. The product's own price stays in the
product's class. The class must exist when the document is saved, and counts as in use while a live
document names it. Without one, nothing changes.

The line then has one tax part for each class. A discount is shared over the classes by value, the
odd penny going to the largest. A price staff set over the configured one is shared in the same
proportion. A credit note for a return gives back the returned line's own parts; a refund by amount
is shared over every row. The tax report takes the tax of a credit from its credit note document; with
invoices off it shares it in proportion, as before. A credit note carries the VAT number of the invoice it corrects.

A line with no price at the time of the order (on request, or waiting for approval) is taxed wholly
in the product's class when staff price it: there is nothing to share its price by.

