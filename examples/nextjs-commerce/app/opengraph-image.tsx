import OpengraphImage from "components/opengraph-image";

// Drawn when asked for: the shop's name is known at run time only.
export const dynamic = "force-dynamic";

export default async function Image() {
  return await OpengraphImage();
}
