import Feed from "@/components/Feed";
import { getFeed, stacks } from "@/lib/api";

export default async function Home() {
  const defaultStacks: string[] = [];
  const cards = await getFeed(defaultStacks);

  return <Feed initialCards={cards} stacks={stacks} defaultStacks={defaultStacks} />;
}
