/** An Astro island: `npm install @bloodshop/checkout react react-dom`, then `checkout.astro`. */
import { BloodShop, CheckoutPage } from "@bloodshop/checkout/ui";
import "@bloodshop/checkout/ui.css";

export default function Checkout({ url, publishableKey }: { url: string; publishableKey: string }) {
  return (
    <BloodShop url={url} publishableKey={publishableKey}>
      <CheckoutPage continueUrl="/" />
    </BloodShop>
  );
}
