import { REPOSITORY } from "lib/constants";
import { shopEnv } from "lib/bloodshop/env";
import { CopyButton } from "./copy-button";

/** The prompt a person gives their coding agent, with this shop's address and present key. */
export async function AgentPrompt({ heading: Heading }: { heading: "h1" | "h2" }) {
  const { publicUrl, key } = await shopEnv();
  const prompt = `Build me a storefront of my own for the demo shop at ${publicUrl}
Its publishable key is ${key}
Read ${publicUrl}/llms.txt first and follow it. The full API is in ${publicUrl}/openapi.json.

I want a small website I can run on this computer: a product list, a basket and a checkout. Payments are tests and nothing is sent, so use made-up details. Run it, place one paid test order through it, and tell me its address and the order number.`;
  const links = [
    ["llms.txt", `${publicUrl}/llms.txt`],
    ["openapi.json", `${publicUrl}/openapi.json`],
    ["Source on GitHub", REPOSITORY],
  ] as const;

  return (
    <section
      aria-labelledby="agents-heading"
      className="mx-auto w-full max-w-(--breakpoint-2xl) px-4 py-8"
    >
      <div className="rounded-lg border border-neutral-200 bg-white p-6 md:p-12 dark:border-neutral-800 dark:bg-black">
        <div className="mx-auto flex max-w-2xl flex-col gap-4">
          <Heading id="agents-heading" className="text-2xl font-bold">
            Point your agent at this shop
          </Heading>
          <p>
            Blood Shop is made for a coding agent to build the shop front: paste
            this into yours and get a storefront of your own on this demo.
          </p>
          <pre className="whitespace-pre-wrap break-words rounded-lg border border-neutral-200 bg-neutral-50 p-4 font-mono text-xs leading-relaxed dark:border-neutral-800 dark:bg-neutral-900">
            {prompt}
          </pre>
          <CopyButton text={prompt} />
          {process.env.SHOP_PUBLISHABLE_KEY_FILE ? (
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              The demo is emptied every night and gets a new key. If yours stops
              working, copy the prompt again.
            </p>
          ) : null}
          <ul className="flex flex-wrap gap-x-6 text-sm">
            {links.map(([title, href]) => (
              <li key={title}>
                <a
                  className="inline-block py-2 underline underline-offset-4"
                  href={href}
                >
                  {title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
