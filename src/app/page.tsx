import VideoFeed from "@/components/VideoFeed";
import { getSession } from "@/lib/auth";
import { FEED_PAGE_SIZE, getMixedFeed } from "@/lib/feed";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getSession();
  const { videos, hasMore } = await getMixedFeed(session, {
    limit: FEED_PAGE_SIZE,
    offset: 0,
  });
  return (
    <VideoFeed
      initialVideos={videos}
      initialHasMore={hasMore}
      isLoggedIn={!!session}
      currentUsername={session?.username ?? null}
    />
  );
}
