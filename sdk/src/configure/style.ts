/** The look, with the variables of `cart.js`: a shop's colours and type on `shop-configurator`. */
export const CSS = `
:host{color-scheme:light;display:block;container-type:inline-size;
--paper:#fff;--ink:#1c2430;--muted:#535c6b;--wash:#f4f2ee;--line:#d5d1c9;--edge:#767d89;
--accent:#0f5c63;--on-accent:#fff;--bad:#a3231a;--bad-wash:#fdf0ee;--ok:#17643a;--field:#fff;--radius:4px;
--font:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--font-head:Georgia,"Times New Roman",serif;--weight-head:700}
.c{all:initial;display:block;color:var(--ink);font:1em/1.5 var(--font);overflow-wrap:break-word}
.c *{box-sizing:border-box}
[hidden]{display:none!important}
fieldset{border:0;margin:0;padding:0;min-width:0}
.step{border-top:1px solid var(--line);padding:24px 0}
legend,.title{font:var(--weight-head) 1.25em/1.2 var(--font-head);padding:0;margin:0 0 4px;float:left;width:100%}
legend+*{clear:both}
p{margin:0 0 8px}
.help,.note{color:var(--muted);font-size:.875em}
.opt{font:400 .875rem var(--font);color:var(--muted)}
.options{display:grid;gap:8px;margin-top:8px}
@container (min-width:560px){.options{grid-template-columns:1fr 1fr}}
.option{display:flex;gap:12px;align-items:flex-start;border:1px solid var(--edge);border-radius:var(--radius);padding:12px;min-height:48px;cursor:pointer;background:var(--paper)}
.option:has(:checked){border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent);background:var(--wash)}
.option:has(:disabled){cursor:default;border-style:dashed;background:var(--wash)}
.option:has(:disabled) .name{color:var(--muted)}
.option input{width:20px;height:20px;margin:2px 0 0;accent-color:var(--accent);flex:none}
.option img,.swatch{width:32px;height:32px;border-radius:var(--radius);object-fit:cover;flex:none}
.words{flex:1;min-width:0}
.name{display:block;font-weight:600}
.words small{display:block;color:var(--muted);font-size:.875em}
.price{font-variant-numeric:tabular-nums;white-space:nowrap}
.why{display:block;font-size:.875em}
label.field{display:block;min-width:0}
label.field>span:first-child{display:block;font-size:.875em;font-weight:600}
input[type=text],textarea,select,input[type=file]{font:inherit;font-size:max(1em,16px);color:var(--ink);background:var(--field);border:1px solid var(--edge);border-radius:var(--radius);min-height:48px;padding:8px;width:100%}
input[type=file]{border-style:dashed}
textarea{min-height:88px}
[aria-invalid=true]{border-color:var(--bad);border-width:2px}
.error{color:var(--bad);font-size:.875em;font-weight:600;margin:4px 0 0}
.error:empty{display:none}
.eye{margin-top:16px}
.eye .title{font-size:1em;font-family:var(--font);float:none;display:block}
.row{display:grid;gap:8px;grid-template-columns:repeat(3,minmax(0,1fr))}
@container (min-width:640px){.row{grid-template-columns:repeat(auto-fill,minmax(112px,1fr))}}
/* A sentence does not fit in a narrow cell: the field at fault takes the row. */
.row>.field:has(.error:not(:empty)){grid-column:1/-1}
/* The prescription as one table: headings once, a row for each eye, at any width. */
.rx{display:grid;grid-template-columns:auto repeat(var(--n,4),minmax(0,1fr));gap:4px 6px;align-items:start;margin-top:8px}
.rx .head{font-size:.875em;font-weight:600;align-self:end}
.eyeline{display:contents}
.eyename{grid-column:1;font-size:.875em;font-weight:600;line-height:48px}
.rx .cell[hidden]:not(.gone){display:block!important;visibility:hidden}
.rx .gone{display:none!important}
.rx .num{display:block}
.rx .sign{width:100%;min-height:32px;margin-top:4px}
.rx input[type=text],.rx select{padding-inline:2px}
.errors{grid-column:1/-1}
.errors:not(:has(.error:not(:empty))){display:none}
.errors .error:not(:empty)::before{content:attr(data-label) ". "}
.extra{margin-top:12px}
.extra summary{cursor:pointer;min-height:44px;line-height:44px;font-weight:600}
.num{display:flex;gap:4px}
.num input{font-variant-numeric:tabular-nums;min-width:0;padding-inline:4px}
.check{display:flex;gap:12px;align-items:center;min-height:44px;cursor:pointer}
.check input{width:20px;height:20px;accent-color:var(--accent);flex:none}
.checks{display:flex;flex-wrap:wrap;gap:0 24px;margin-top:8px}
button{font:inherit;cursor:pointer;min-height:48px;border-radius:var(--radius);border:1px solid var(--edge);background:var(--paper);color:var(--ink);padding:8px 16px}
.sign{padding:0;width:32px;flex:none}
.go{width:100%;background:var(--accent);border-color:var(--accent);color:var(--on-accent);font-weight:700}
.go[aria-busy=true]{opacity:.7;cursor:progress}
.more{margin-top:8px;min-height:44px}
.review{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 16px;margin:0 0 16px;font-size:.875em;font-variant-numeric:tabular-nums}
.review:empty{display:none}
.review dt{font-weight:600}
.review dd{margin:0}
.sum{border-top:2px solid var(--ink);padding-top:16px}
.sum>*+.review,.sum>.field+*{margin-top:12px}
.lines{margin:0 0 8px;padding:0;list-style:none;font-size:.875em}
.lines li,.total{display:flex;justify-content:space-between;gap:16px;align-items:baseline}
.total{font:var(--weight-head) 1.5em/1.3 var(--font-head);margin-bottom:4px}
.total.stale .price{color:var(--muted)}
.status{margin:8px 0 0;font-weight:600}
.status:empty{display:none}
.status.bad{color:var(--bad)}
.status.ok{color:var(--ok)}
:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
.vh{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
/* The trade job form: a label column, small choices in a line. */
.form{font-size:.9375em}
.form .step{padding:8px 0}
.form legend,.form .title{font:600 1em/1.5 var(--font)}
.form .options{display:flex;flex-wrap:wrap;margin-top:4px}
.form .option{padding:8px 12px;gap:8px;min-height:40px}
.form .option input{width:16px;height:16px;margin-top:4px}
.form .words small{display:none}
.form input[type=text],.form select{min-height:40px;padding:4px 8px}
.form textarea{min-height:56px}
@container (min-width:720px){
.form .step{display:grid;grid-template-columns:11em minmax(0,1fr);gap:0 16px;align-items:start}
.form .step>legend{float:left;margin-top:8px}
.form .step>.body{grid-column:2;grid-row:1;clear:none}
}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;
