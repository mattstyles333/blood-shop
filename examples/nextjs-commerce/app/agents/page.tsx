import { AgentPrompt } from "components/agents/agent-prompt";
import Footer from "components/layout/footer";

export const metadata = {
  title: "Point your agent at this shop",
  description:
    "A prompt for your coding agent: build your own storefront on this demo shop.",
};

export default function AgentsPage() {
  return (
    <>
      <AgentPrompt heading="h1" />
      <Footer />
    </>
  );
}
