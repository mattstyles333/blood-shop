# Writing a domain

A domain is a folder under `src/` and one line in `src/app/wiring.blood`. `src/store/` is the
example to copy.

| File | Holds |
|---|---|
| `api.blood` | the service (paths, parameters, doc comments) and the request and response types |
| `sql.blood` | every query |
| `logic.blood` | rules: values in, values out |
| `layer.blood` | the service's implementation, and `mount` |

Each folder is its own Blood namespace, but type names become component names in
`/openapi.json`, so **type names must be unique across the whole server** (the server refuses to
start if two different types share a name).

## A complete domain: notes

`src/note/api.blood`:

```blood
namespace note

@derive(http.Api, kit.Docs)
@http.api(prefix: "/v1", summary: "Notes")
pub service Notes {
    /// Notes, by ID.
    /// - `limit`: page size, 1 to 100, default 20.
    /// - `cursor`: `page.next_cursor` of the page before.
    @http.get(path: "/admin/notes")
    fn notes_list(limit: Option<u64>, cursor: Option<str>) -> kit.List<Note> fails { http.Answered }

    /// Writes a note.
    @http.post(path: "/admin/notes")
    fn notes_create(input: NoteInput) -> Note fails { http.Answered }
}

@derive(sql.Row, std.Json, kit.Shape)
pub struct Note {
    pub id: str,
    pub text: str,
}

@derive(std.Json, kit.Shape)
pub struct NoteInput {
    @kit.Shape(example: "Call back on Monday")
    pub text: str,
}
```

`src/note/sql.blood`:

```blood
namespace note

pub fn notes_after(store: str, after: str, limit: u64) -> Vec<Note> needs { sql.Db } fails { sql.Error } {
    let take = limit.to_i64()
    sql"select id, text from note where store_id = $store and id > $after order by id limit $take".query_as<Note>()?
}

pub fn insert_note(store: str, text: str) -> Note needs { sql.Db } fails { sql.Error } {
    sql"insert into note (store_id, text) values ($store, $text) returning id, text".query_one<Note>()?
}
```

`src/note/layer.blood`:

```blood
namespace note

priv fn answer(mut at: http.At<Notes.Routes>) -> http.Response needs { sql.Db, sql.pg.Pg, kit.Ctx, std.sys.Stdio } {
    provide { Notes.Live } { Notes.handle(mut at) }
}

pub fn mount(mut w: kit.Walk) needs { sql.Db, sql.pg.Pg, kit.Ctx, std.sys.Stdio } {
    kit.serve<Notes.Routes>(mut w, Notes.contract(), Notes.docs()) { mut at => answer(mut at) }
}

pub layer Notes.Live: Notes needs { sql.Db, sql.pg.Pg, kit.Ctx, std.sys.Stdio } {
    fn notes_list(limit: Option<u64>, cursor: Option<str>) -> kit.List<Note> fails { http.Answered } {
        let store = kit.need_scope("read")?
        let size = kit.page_limit(limit)
        let after = kit.cursor_key(cursor)?
        try {
            let rows = notes_after(store, after, size + 1u64)?
            kit.page(move rows, size, |n: Note| n.id.clone())
        } catch {
            e => fail kit.db_error(e),
        }
    }

    fn notes_create(input: NoteInput) -> Note fails { http.Answered } {
        let store = kit.need_scope("write")?
        if input.text.len() == 0u64 {
            fail kit.invalid([kit.field_error("text", "required", "Write something.")])
        }
        try {
            let made = insert_note(store, input.text)?
            kit.emit("note.created", "note", made.id, kit.empty_object())?
            kit.Ctx.made(made.id)
            made
        } catch {
            e => fail kit.db_error(e),
        }
    }
}
```

`src/app/wiring.blood`, one line:

```blood
    note.mount(mut w)
```

The table needs a `store_id` column, and its constraints names.

## What the server does for you

- Every operation runs on a worker thread. You cannot forget it.
- Every method but GET runs in one transaction, committed only when the answer is below 400. Never
  begin, commit or roll back in a handler. A GET runs without one: it must not write.
- A JSON field the request type does not have is refused (422 `unknown_field`, with its path).
- Errors are `application/problem+json` with `code` and `request_id`; `X-Request-Id` is on every
  answer.
- `/openapi.json` comes from the service and its types. The operation ID is the function name
  with the first `_` turned into `.` (`notes_list` is `notes.list`). The first doc line is the
  summary; a line ``- `name`: text`` describes that parameter.
- A body over 1 MiB (or the operation's `max_body:`) answers 413.

## Refusing

- `fail kit.refuse("not_found", "No note has this ID.")`
- `fail kit.invalid([kit.field_error("lines[0].qty", "invalid", "Use 1 or more.")])`
- A new code is one line in `kit.codes` (`src/kit/problem.blood`).
- A constraint you want reported against a field is one line in `kit.constraint_code`.

When a `try` block both refuses and queries, pass the refusal through:

```blood
} catch {
    http.Answered { answer } => fail http.Answered { answer },
    e => fail kit.db_error(e),
}
```

## Types

`@derive(kit.Shape)` takes structs and enums without fields. Field names are the wire names. A
field with a default, or an `Option`, may be left out of a request. Field attributes:
`@kit.Shape(example: "uk", format: "email", minimum: 0, maximum: 100)`; they describe and do not
validate, so check the value in `logic`.

- Money: `kit.money(1999, "GBP")`, or `kit.money_of(engine_money)`.
- A `jsonb` column or free-form field: `kit.Json`; select `col::text`, bind `${value}::jsonb`.
- Lists: `kit.List<T>` with `kit.page_limit`, `kit.cursor_key` and `kit.page`, as above. Query
  `size + 1` rows ordered by the cursor's key.
- Tokens: `kit.new_token("sk")`, stored only as `kit.hash(token)`; signatures: `kit.hmac`.

## Traps

- **A panic or failed overflow check in a handler stops the whole process.** Postgres rolls the
  transaction back, but every request in flight is lost. Index with `v.get`, use checked
  arithmetic on values from outside, and run the server under a supervisor that restarts it.
- **A closure takes its services from where it is created, not where it is called.** That is why
  `answer` is a named function and why the transaction is opened in `app/server.blood` around the
  `mount` calls. A `provide` added inside `kit.serve` would not reach any handler.
- `kit.db_error` reads the constraint name from the pool's last server error. Under load another
  request can overwrite it, so the field named in a 422 can be missing. The status stays right.
- Writes that touch several rows of one store can deadlock (503). Lock one parent row first, as
  `store.upsert_market` does.
- Past 256 requests waiting for a worker the server answers 503 itself.
- A body over eight times the limit is refused by the transport, in plain text.
- An unmatched path under load, and the transport's own 400 and 408, are not all written by the
  kit.

## For k1b: callers and idempotency

- `app.identify` (`src/app/caller.blood`) returns the `kit.Caller` of a request. Replace it with
  key and token checks, and delete `DEV_STORE` (config, `serve`'s listen address, README).
- A POST handler names what it made with `kit.Ctx.made(id)`, inside its own transaction.
- `app.in_transaction` (`src/app/server.blood`) is where the idempotency row belongs: claim the
  key before `domains(mut w)`, and before `commit` store `kit.Ctx.resource_made()` and the status
  in the same transaction.
- Replay rebuilds the reply from the resource ID: add to `kit.serve` a domain function
  `(operation: str, resource_id: str) -> http.Response`, called instead of `run` when the key was
  already used. It is a plain function of the domain, built from the same queries as its GET.
