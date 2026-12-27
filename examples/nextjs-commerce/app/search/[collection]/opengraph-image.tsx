import OpengraphImage from "components/opengraph-image";
import { getCollection } from "lib/bloodshop";

export default async function Image(props: {
  params: Promise<{ collection: string }>;
}) {
  const { collection: handle } = await props.params;
  const collection = await getCollection(handle);
  const title = collection?.seo?.title || collection?.title;

  return await OpengraphImage({ title });
}
