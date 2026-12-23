#!/usr/bin/env node
// Every column in migrations/ that holds a person must be listed in src/people/privacy.tsv, so
// that whoever adds one decides what `me.export` and `me.delete` do with it. Needs no database.
import { readdirSync, readFileSync } from 'node:fs'

const PERSON = /^(.*_)?(customer_id|email|phone|address|answers)$|^(first_name|last_name|line1|postcode|order_id|note|po_number|attribution|profile|reference|actor|author|reason|subject|invited_by|customer_session_id|sign_up|value|body|filename)$/

// Split at the commas outside brackets and quotes.
function parts(text) {
  const out = []
  let depth = 0
  let quoted = false
  let from = 0
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (c === "'") quoted = !quoted
    else if (quoted) continue
    else if (c === '(') depth++
    else if (c === ')') depth--
    else if (c === ',' && depth === 0) {
      out.push(text.slice(from, i).trim())
      from = i + 1
    }
  }
  out.push(text.slice(from).trim())
  return out
}

// The statements of a file, without comments, and the same text with strings emptied, to count in.
function split(sql) {
  const statements = []
  let text = ''
  let bare = ''
  const token = /--[^\n]*|\/\*[\s\S]*?\*\/|'(?:[^']|'')*'|(\$\w*\$)[\s\S]*?\1|;|[^-/'$;]+|[\s\S]/g
  for (const [t] of sql.matchAll(token)) {
    if (t.startsWith('--') || t.startsWith('/*')) {
      text += ' '
      bare += ' '
    } else if (t === ';') {
      statements.push(text.trim())
      text = ''
      bare += t
    } else {
      text += t
      bare += t.startsWith("'") ? "''" : t
    }
  }
  statements.push(text.trim())
  return { statements, bare }
}

const statement = /^(?:CREATE\s+(?:UNLOGGED\s+)?TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(\w+)\s*\(([\s\S]*)\)[^)]*|ALTER\s+TABLE\s+(?:IF\s+EXISTS\s+)?(?:ONLY\s+)?(\w+)\s+([\s\S]*)|DROP\s+TABLE\s+(?:IF\s+EXISTS\s+)?(\w+)[\s\S]*)$/i

const tables = new Map()
for (const file of readdirSync('migrations').filter((f) => f.endsWith('.sql')).sort()) {
  const { statements, bare } = split(readFileSync(`migrations/${file}`, 'utf8'))
  let read = 0
  for (const text of statements) {
    const found = text.match(statement)
    if (!found) continue
    const [, created, body, altered, changes, dropped] = found
    if (created || altered) read++
    if (created) {
      const columns = parts(body)
        .map((p) => p.split(/\s+/)[0])
        .filter((w) => !/^(CONSTRAINT|PRIMARY|UNIQUE|FOREIGN|CHECK|EXCLUDE|LIKE)$/i.test(w))
      tables.set(created, new Set(columns))
    } else if (altered) {
      const columns = tables.get(altered) ?? new Set()
      for (const change of parts(changes)) {
        const renamedTable = change.match(/^RENAME\s+TO\s+(\w+)/i)
        const renamed = change.match(/^RENAME\s+(?:COLUMN\s+)?(\w+)\s+TO\s+(\w+)/i)
        const added = change.match(/^ADD\s+(?:COLUMN\s+)?(?:IF\s+NOT\s+EXISTS\s+)?(?!CONSTRAINT|PRIMARY|UNIQUE|FOREIGN|CHECK|EXCLUDE)(\w+)/i)
        const gone = change.match(/^DROP\s+(?:COLUMN\s+)?(?:IF\s+EXISTS\s+)?(?!CONSTRAINT)(\w+)/i)
        if (renamedTable) {
          tables.delete(altered)
          tables.set(renamedTable[1], columns)
        } else if (renamed) {
          columns.delete(renamed[1])
          columns.add(renamed[2])
        } else if (added) columns.add(added[1])
        else if (gone) columns.delete(gone[1])
      }
    } else tables.delete(dropped)
  }
  // Whatever makes or changes a table and was not read would hide its columns.
  const written = bare.match(/\b(CREATE\s+(?:(?:GLOBAL|LOCAL|TEMP|TEMPORARY|UNLOGGED|FOREIGN)\s+)*TABLE|ALTER\s+(?:FOREIGN\s+)?TABLE)\b/gi)?.length ?? 0
  if (written !== read) {
    console.error(`migrations/${file}: ${written} CREATE TABLE or ALTER TABLE, ${read} read. Write each as a statement of its own, the name plain, the columns in brackets.`)
    process.exit(1)
  }
}

const listed = new Map()
for (const line of readFileSync('src/people/privacy.tsv', 'utf8').split('\n')) {
  if (!line || line.startsWith('#')) continue
  const [table, columns, what, erased] = line.split('\t')
  listed.set(table, { columns: columns.split(' '), what, erased })
}

const read = readFileSync('src/people/export.blood', 'utf8')
const faults = []
for (const [table, columns] of tables) {
  const entry = listed.get(table)
  for (const column of columns) {
    if (PERSON.test(column) && !entry?.columns.includes(column)) faults.push(`${table}.${column} may hold a person and is not listed`)
  }
}
// What erasing a person writes: `erase.blood`, and in `company` the functions it calls.
const company = readFileSync('src/company/public.blood', 'utf8')
const leaving = ['blank_if_empty', 'leave_companies'].map((name) => {
  const from = company.indexOf(`fn ${name}(`)
  if (from < 0) faults.push(`src/company/public.blood has no ${name}`)
  return company.slice(from, company.indexOf('\n}\n', from))
})
const erasing = [readFileSync('src/people/erase.blood', 'utf8'), ...leaving].join('\n')
const writes = new Set([...erasing.matchAll(/(?<!key )\b(?:update|delete from|insert into) (\w+)\b/g)].map((m) => m[1]))
writes.delete('of')
for (const table of writes) {
  if (tables.has(table) && listed.get(table)?.erased !== 'erased') faults.push(`${table} is written by the erasure: list it as erased`)
}

for (const [table, { columns, what, erased }] of listed) {
  if (erased === 'erased') {
    if (!writes.has(table)) faults.push(`${table} is listed as erased and the erasure does not write it`)
  } else if (!erased?.startsWith('kept: ')) faults.push(`${table}: say erased, or "kept: " and why`)
  for (const column of columns) if (!tables.get(table)?.has(column)) faults.push(`${table}.${column} is listed and no migration has it`)
  if (what === 'export') {
    if (!new RegExp(`\\b(from|join) ${table}\\b`).test(read)) faults.push(`${table} is listed as exported and export.blood does not read it`)
  } else if (!what?.startsWith('out: ')) faults.push(`${table}: say export, or "out: " and why`)
}
if (faults.length) {
  console.error(`${faults.join('\n')}\nDecide what me.export and me.delete do with it, then list it in src/people/privacy.tsv.`)
  process.exit(1)
}
