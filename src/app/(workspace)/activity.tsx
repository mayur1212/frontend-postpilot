import { router } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityRows } from "@/components/activity";
import { Pagination } from "@/components/pagination";
import { Card, Empty, Failure, Heading, Loading, Screen } from "@/components/ui";
import { useResource } from "@/hooks/async";
import { dashboardApi } from "@/services/postpilot";

export default function Activity() {
  const [page, setPage] = useState(1);
  const { data, error, loading, refresh } = useResource(useCallback(() => dashboardApi.activity(page), [page]), 30000);
  return <Screen refreshing={loading && !!data} onRefresh={() => void refresh()}>
    <Heading title="Activity history" back={() => router.canGoBack() ? router.back() : router.replace("/home")} />
    {error && <Failure message={error} retry={() => void refresh()} />}
    {loading ? <Loading /> : data && <>
      {data.items.length ? <Card><ActivityRows items={data.items} /></Card> : <Empty title="No activity yet" icon="time-outline" />}
      <Pagination data={data} change={setPage} />
    </>}
  </Screen>;
}
