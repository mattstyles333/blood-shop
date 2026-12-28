import OpengraphImage from "components/opengraph-image";
import { getPage } from "lib/bloodshop";

export default async function Image(props: {
  params: Promise<{ page: string }>;
}) {
  const { page: handle } = await props.params;
  const page = await getPage(handle);
  const title = page?.seo?.title || page?.title;

  return await OpengraphImage({ title });
}
