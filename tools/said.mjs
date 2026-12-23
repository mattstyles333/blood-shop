// Compares engine.words with what the configurator can say to a shopper, both ways: every sentence
// in its sources has a row, and every row's sentence is still there. Publish-time faults (the
// parser, the limit and wait checks) speak to staff and are left out.
import { readFileSync, readdirSync } from 'node:fs'

const engine = new URL('../packages/engine/src/', import.meta.url)
const staff = /^(parse.*|read|limits|waits|doc)\.blood$|_tests\.blood$/
const found = new Set()
for (const name of readdirSync(new URL('configure/', engine))) {
  if (staff.test(name)) continue
  const code = readFileSync(new URL(`configure/${name}`, engine), 'utf8').replace(/^\s*\/\/.*$/gm, '')
  // A sentence is a literal with a capital, a space and a full stop; a summary value has no stop.
  for (const [, sentence, value] of code.matchAll(/"([A-Z][^"\\\n]* [^"\\\n]*\.)\\?"|\bvalue = "([^"\n]+)"/g)) {
    found.add((sentence ?? value).replace(/\$(\{[^}]*\}|[a-z_]+)/g, '{n}'))
  }
}
const table = readFileSync(new URL('words/words.blood', engine), 'utf8')
const rows = new Set([...table.matchAll(/^\s*said: \[(.*)\],$/gm)].flatMap(m => [...m[1].matchAll(/"([^"]*)"/g)].map(s => s[1])))
const bad = [
  ...[...found].filter(s => !rows.has(s)).map(s => `no words in engine.words for: ${s}`),
  ...[...rows].filter(s => !found.has(s)).map(s => `engine.words has a sentence the engine no longer says: ${s}`),
]
if (bad.length || !found.size) {
  console.error(bad.join('\n') || 'no sentences found')
  process.exit(1)
}
