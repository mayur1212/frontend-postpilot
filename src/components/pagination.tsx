import { View } from "react-native";
import type { Page } from "@/types/api";
import { Body, IconButton, layout } from "./ui";

export function Pagination({ data, change }: { data: Page<unknown>; change: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(data.total / data.pageSize));
  if (pages === 1 && data.page === 1) return null;
  return <View style={layout.between}>
    <IconButton icon="chevron-back" label="Previous page" onPress={() => change(data.page - 1)} disabled={data.page <= 1} />
    <Body subtle>Page {data.page} of {pages}</Body>
    <IconButton icon="chevron-forward" label="Next page" onPress={() => change(data.page + 1)} disabled={data.page >= pages} />
  </View>;
}
