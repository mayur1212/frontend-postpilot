import { router } from "expo-router";
import { useCallback, useState } from "react";
import { Pagination } from "@/components/pagination";
import { PostPreview } from "@/components/post";
import { Body, Empty, Failure, Heading, Loading, Screen } from "@/components/ui";
import { useResource } from "@/hooks/async";
import { dashboardApi } from "@/services/postpilot";
import { formatDate } from "@/utils/date";

export default function Feed() {
  const [page, setPage] = useState(1);
  const { data, error, loading, refresh } = useResource(useCallback(() => dashboardApi.feed(page), [page]), 30000);
  return <Screen refreshing={loading && !!data} onRefresh={() => void refresh()}>
    <Heading title="Published feed" subtitle="Posts published automatically by PostPilot."
      back={() => router.canGoBack() ? router.back() : router.replace("/home")} />
    {error && <Failure message={error} retry={() => void refresh()} />}
    {loading ? <Loading /> : data && <>
      {!data.items.length && <Empty title="No published posts yet" icon="paper-plane-outline" />}
      {data.items.map((entry) => <PostPreview key={entry.id} {...entry.content} status="published" />)}
      {data.items.length === 1 && <Body subtle>Published {formatDate(data.items[0].publishedAt)}</Body>}
      <Pagination data={data} change={setPage} />
    </>}
  </Screen>;
}
