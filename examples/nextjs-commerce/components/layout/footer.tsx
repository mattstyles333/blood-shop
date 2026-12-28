import Link from "next/link";

import FooterMenu from "components/layout/footer-menu";
import LogoSquare from "components/logo-square";
import { getMenu } from "lib/bloodshop";
import { shopEnv } from "lib/bloodshop/env";
import { REPOSITORY } from "lib/constants";
import { siteName } from "lib/utils";
import { Suspense } from "react";

export default async function Footer() {
  const skeleton =
    "w-full h-6 animate-pulse rounded-sm bg-neutral-200 dark:bg-neutral-700";
  const menu = await getMenu("footer");
  const { publicUrl } = await shopEnv();
  const links = [
    ["API reference", `${publicUrl}/openapi.json`],
    ["llms.txt", `${publicUrl}/llms.txt`],
    ["Source on GitHub", REPOSITORY],
  ] as const;

  return (
    <footer className="text-sm text-neutral-500 dark:text-neutral-400">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 border-t border-neutral-200 px-6 py-12 text-sm md:flex-row md:gap-12 md:px-4 min-[1320px]:px-0 dark:border-neutral-700">
        <div>
          <Link
            className="flex items-center gap-2 text-black md:pt-1 dark:text-white"
            href="/"
          >
            <LogoSquare size="sm" />
            <span className="uppercase">{siteName}</span>
          </Link>
        </div>
        <Suspense
          fallback={
            <div className="flex h-[188px] w-[200px] flex-col gap-2">
              <div className={skeleton} />
              <div className={skeleton} />
              <div className={skeleton} />
              <div className={skeleton} />
              <div className={skeleton} />
              <div className={skeleton} />
            </div>
          }
        >
          <FooterMenu menu={menu} />
        </Suspense>
        <ul className="md:ml-auto">
          <li>
            <Link
              className="block p-2 text-lg underline-offset-4 hover:text-black hover:underline md:text-sm dark:hover:text-neutral-300"
              href="/agents"
              prefetch={false}
            >
              Point your agent at this shop
            </Link>
          </li>
          {links.map(([title, href]) => (
            <li key={title}>
              <a
                className="block p-2 text-lg underline-offset-4 hover:text-black hover:underline md:text-sm dark:hover:text-neutral-300"
                href={href}
              >
                {title}
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div className="border-t border-neutral-200 py-6 text-sm dark:border-neutral-700">
        <div className="mx-auto w-full max-w-7xl px-4 min-[1320px]:px-0">
          <p>
            Storefront:{" "}
            <a
              className="underline underline-offset-4"
              href="https://github.com/vercel/commerce"
            >
              Next.js Commerce
            </a>{" "}
            by Vercel (MIT). Shop: Blood Shop.
          </p>
        </div>
      </div>
    </footer>
  );
}
