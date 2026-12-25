import { router } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Pagination } from "@/components/pagination";
import { PostCard } from "@/components/post";
import { Button, Empty, Failure, Field, Heading, Loading, Screen, layout } from "@/components/ui";
import { color } from "@/constants/theme";
import { useResource } from "@/hooks/async";
import { postsApi } from "@/services/postpilot";
import type { PostStatus } from "@/types/api";

const filters = ["All", "Draft", "Scheduled", "Published", "Failed"] as const;
type Filter = (typeof filters)[number];

export default function Posts() {
  const [filter, setFilter] = useState<Filter>("All");
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);
  const load = useCallback(() => postsApi.list({
    status: filter === "All" ? undefined : filter.toLowerCase() as PostStatus, search: term, page,
  }), [filter, term, page]);
  const { data, error, loading, refresh } = useResource(load, 30000);
  const submitSearch = () => { setPage(1); setTerm(search.trim()); };
  return <Screen wide refreshing={loading && !!data} onRefresh={() => void refresh()}>
    <Heading title="My posts" action={<Button label="Published feed" variant="secondary" onPress={() => router.push("/feed")} />} />
    <Field label="Search posts" placeholder="Search by title, description, or topic" value={search}
      onChangeText={(value) => { setSearch(value); if (!value) { setTerm(""); setPage(1); } }}
      returnKeyType="search" onSubmitEditing={submitSearch}
      trailing={<Button label="Search" variant="quiet" onPress={submitSearch} />} />
    <View style={layout.wrap}>{filters.map((item) => <Pressable key={item} accessibilityRole="button"
      accessibilityState={{ selected: filter === item }} onPress={() => { setFilter(item); setPage(1); }}
      style={[styles.filter, filter === item && styles.selected]}>
      <Text style={[styles.filterText, filter === item && styles.selectedText]}>{item}</Text>
    </Pressable>)}</View>
    {error ? <Failure message={error} retry={() => void refresh()} /> : null}
    {loading ? <Loading label="Loading posts…" /> : data && <>
      {!data.items.length && <Empty title={term ? "No matching posts" : filter === "All" ? "No posts yet" : `No ${filter.toLowerCase()} posts`}
        action={term ? <Button label="Clear search" variant="secondary" onPress={() => { setSearch(""); setTerm(""); setPage(1); }} />
          : filter === "All" ? <Button label="Create a post" onPress={() => router.push("/create")} /> : undefined} />}
      <View style={styles.grid}>{data.items.map((post) => <View style={styles.cell} key={post.id}>
        <PostCard post={post} onOpen={() => router.push({ pathname: "/post/[id]", params: { id: post.id } })} />
      </View>)}</View>
      <Pagination data={data} change={setPage} />
    </>}
  </Screen>;
}
const styles = StyleSheet.create({
  filter: { borderRadius: 24, minHeight: 44, paddingHorizontal: 13, justifyContent: "center",
    backgroundColor: color.surface, borderWidth: 1, borderColor: color.border },
  selected: { backgroundColor: color.primary, borderColor: color.primary },
  filterText: { color: color.muted, fontWeight: "700", fontSize: 13 },
  selectedText: { color: color.white },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  cell: { flexGrow: 1, flexBasis: 310, minWidth: 0 },
});
