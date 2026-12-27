import "./layers.css";
import { DemoLine } from "components/shop/demo-line";
import { Navbar } from "components/layout/navbar";
import { ShopProvider } from "components/shop/provider";
import { GeistSans } from "geist/font/sans";
import { ReactNode } from "react";
import { Toaster } from "sonner";
import "./globals.css";
import { shopEnv } from "lib/bloodshop/env";
import { baseUrl, siteName } from "lib/utils";
import { connection } from "next/server";

export const metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: siteName,
    template: `%s | ${siteName}`,
  },
  robots: {
    follow: true,
    index: true,
  },
};

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  // The shop's address and key are read when a page is asked for, not when it is built.
  await connection();
  const { publicUrl, key } = await shopEnv();

  return (
    <html lang="en-GB" className={GeistSans.variable}>
      <body className="bg-neutral-50 text-black selection:bg-teal-300 dark:bg-neutral-900 dark:text-white dark:selection:bg-pink-500 dark:selection:text-white">
        <ShopProvider
          url={publicUrl}
          publishableKey={key}
          header={
            <>
              <DemoLine />
              <Navbar />
            </>
          }
        >
          {children}
        </ShopProvider>
        <Toaster closeButton />
      </body>
    </html>
  );
}
