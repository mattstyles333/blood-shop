import { Order } from "components/shop/order";

export const metadata = { title: "Your order", robots: { index: false } };

export default async function OrderRoute(props: {
  params: Promise<{ id: string }>;
}) {
  return <Order id={(await props.params).id} />;
}
