import { Carousel } from "components/carousel";
import { ThreeItemGrid } from "components/grid/three-items";
import Footer from "components/layout/footer";
import { AgentPrompt } from "components/agents/agent-prompt";

export const metadata = {
  description:
    "A demo shop: the Next.js Commerce storefront on the Blood Shop API.",
  openGraph: {
    type: "website",
  },
};

export default function HomePage() {
  return (
    <>
      <ThreeItemGrid />
      <Carousel />
      <AgentPrompt heading="h2" />
      <Footer />
    </>
  );
}
