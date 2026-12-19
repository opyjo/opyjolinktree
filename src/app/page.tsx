import AppDirectory from "./components/AppDirectory";
import { loadLinksFromServer } from "@/lib/links-server";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { links, source, missingFromFirestore, hiddenCount } =
    await loadLinksFromServer();

  return (
    <AppDirectory
      initialLinks={links}
      initialSource={source}
      initialMissingCount={missingFromFirestore}
      initialHiddenCount={hiddenCount}
    />
  );
}
