import type { ProblemField, Problem, ProblemCode } from "./generated/types.ts";

/**
 * A refusal. Switch on `code`; `fix` says what to do about it.
 * `network_error` (status 0) means no answer arrived at all.
 */
export class ShopProblem extends Error {
  override readonly name = "ShopProblem";
  readonly status: number;
  readonly code: ProblemCode | "network_error" | (string & {});
  readonly title: string;
  readonly detail: string;
  readonly fix: string;
  /** The refused fields, each with its path, for example `lines[0].answers.sphere`. */
  readonly fields: ProblemField[];
  readonly requestId: string;
  /** The key this write was sent with: repeat the call with it, not to do the work twice. */
  readonly idempotencyKey: string | undefined;

  constructor(problem: Omit<Problem, "code"> & { code: string }, idempotencyKey?: string, cause?: unknown) {
    super(`${problem.code}: ${problem.detail || problem.title}`, { cause });
    this.status = problem.status;
    this.code = problem.code;
    this.title = problem.title;
    this.detail = problem.detail;
    this.fix = problem.fix;
    this.fields = problem.fields;
    this.requestId = problem.request_id;
    this.idempotencyKey = idempotencyKey;
  }
}

/** The problem of an error reply, also when something between us and the server wrote it. */
export function problemOf(reply: Response, text: string, idempotencyKey?: string): ShopProblem {
  let body: unknown = null;
  try {
    body = JSON.parse(text);
  } catch {
    // Not from the server: described by its status below.
  }
  if (typeof body === "object" && body !== null && "code" in body) return new ShopProblem(body as Problem, idempotencyKey);
  return new ShopProblem(
    {
      status: reply.status,
      code: reply.status === 503 ? "unavailable" : "internal",
      title: reply.statusText,
      detail: `HTTP ${reply.status} without a problem body`,
      fix: "Check the URL, and retry shortly.",
      fields: [],
      price: null,
      request_id: reply.headers.get("X-Request-Id") ?? "",
    },
    idempotencyKey,
  );
}
