import { router } from "expo-router";
import { StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { ActivityRows } from "@/components/activity";
import { Avatar } from "@/components/post";
import { Body, Brand, Button, Card, Failure, Icon, IconButton, IconName, Loading, Notice, Screen, SectionTitle, layout } from "@/components/ui";
import { color, radius } from "@/constants/theme";
import { useAction, useResource } from "@/hooks/async";
import { dashboardApi, schedulesApi } from "@/services/postpilot";
import { composerActions, useAppDispatch, useAppSelector } from "@/store";
import type { Stats } from "@/types/api";
import { formatDate } from "@/utils/date";

async function getDashboard() {
  const [stats, upcoming, activity] = await Promise.all([dashboardApi.stats(), dashboardApi.upcoming(), dashboardApi.activity(1, 5)]);
  return { stats, upcoming, activity: activity.items };
}
type Metric = { key: "total" | "draft" | "scheduled" | "published" | "failed"; label: string; icon: IconName; bg: string; tint: string };
const metrics: Metric[] = [
  { key: "total", label: "Total posts", icon: "layers-outline", bg: color.lavender, tint: color.primaryDark },
  { key: "draft", label: "Drafts", icon: "document-text-outline", bg: color.lavender, tint: color.primaryDark },
  { key: "scheduled", label: "Scheduled", icon: "calendar-outline", bg: color.cream, tint: color.amber },
  { key: "published", label: "Published", icon: "paper-plane-outline", bg: color.mint, tint: color.green },
  { key: "failed", label: "Failed", icon: "alert-circle-outline", bg: color.rose, tint: color.red },
];
function Metrics({ stats, wide }: { stats: Stats; wide: boolean }) {
  return <View style={styles.metrics}>{metrics.map(({ key, label, icon, bg, tint }) =>
    <View key={key} style={[styles.metric, wide && styles.desktopMetric]}>
      <View style={[styles.metricIcon, { backgroundColor: bg }]}><Icon name={icon} tint={tint} size={18} /></View>
      <Text testID={`stat-${key}`} style={styles.metricValue}>{stats[key]}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>)}</View>;
}

export default function Home() {
  const { user, business } = useAppSelector((state) => state.session);
  const dispatch = useAppDispatch();
  const { width } = useWindowDimensions();
  const resource = useResource(getDashboard, 30000);
  const action = useAction();
  const data = resource.data;
  const goCreate = () => { dispatch(composerActions.reset()); router.push("/create"); };
  return <Screen wide refreshing={resource.loading && !!data} onRefresh={() => void resource.refresh()}>
    <View style={layout.between}><Brand /><Avatar name={user?.fullName || ""} /></View>
    <View style={styles.hero}>
      <View style={styles.heroCircle} /><View style={styles.heroRing} />
      <View style={layout.stack}>
        <Text accessibilityRole="header" style={styles.heroTitle}>Welcome, {user?.fullName.split(" ")[0]}</Text>
        <Text style={styles.heroText}>{business?.businessName}</Text>
      </View>
      <View style={styles.heroButton}><Button label="Create new post" icon="add" variant="secondary" onPress={goCreate} /></View>
    </View>
    <View style={layout.between}>
      <SectionTitle>Post overview</SectionTitle>
      <IconButton icon="refresh-outline" label="Refresh dashboard" onPress={() => void resource.refresh()} disabled={resource.loading} />
    </View>
    {!!resource.error && <Failure message={resource.error} retry={() => void resource.refresh()} />}
    {!data && resource.loading && <Loading label="Loading dashboard…" />}
    {data && <>
      <Metrics stats={data.stats} wide={width >= 840} />
      <View style={styles.columns}>
        <View style={styles.column}><Card>
          <View style={layout.between}><SectionTitle>Upcoming</SectionTitle><Icon name="calendar-outline" /></View>
          {data.upcoming.length === 0 && <Body subtle>No scheduled posts coming up.</Body>}
          {data.upcoming.map((item) => <View key={item.id} style={styles.schedule}>
            <Text style={styles.itemTitle}>{item.title}</Text>
            {!!item.nextRunAt && <Body subtle>{formatDate(item.nextRunAt, item.timezone)} · {item.timezone}</Body>}
            <Button label="Manage schedule" variant="quiet"
              onPress={() => router.push({ pathname: "/schedule", params: { postId: item.postId, id: item.id } })} />
          </View>)}
          <Button label="Open calendar" variant="secondary" onPress={() => router.push("/calendar")} />
        </Card></View>
        <View style={styles.column}><Card>
          <View style={layout.between}><SectionTitle>Recent activity</SectionTitle><Icon name="pulse-outline" /></View>
          {data.activity.length ? <ActivityRows items={data.activity} /> : <Body subtle>Activity appears as you save, schedule, and publish posts.</Body>}
          <Button label="View activity history" variant="secondary" onPress={() => router.push("/activity")} />
        </Card></View>
      </View>
      {!!data.stats.failedJobs.length && <Card>
        <SectionTitle>Failed publications</SectionTitle>
        <Notice message={action.error} />
        {data.stats.failedJobs.map((job) => <View key={job.scheduleId} style={layout.stack}>
          <Text style={styles.itemTitle}>{job.title}</Text>
          <Body subtle>{job.lastError} · {job.attempts} attempt{job.attempts === 1 ? "" : "s"}</Body>
          <Button label="Retry publication" variant="secondary" icon="refresh" busy={action.busy} onPress={() => void action.run(async () => {
            await schedulesApi.retry(job.scheduleId);
            await resource.refresh();
          })} />
        </View>)}
      </Card>}
      <Card><View style={layout.between}><SectionTitle>Internal feed</SectionTitle><Icon name="paper-plane-outline" /></View>
        <Body subtle>{data.stats.publicationCount} published {data.stats.publicationCount === 1 ? "entry" : "entries"}</Body>
        <Button label="Open published feed" variant="secondary" onPress={() => router.push("/feed")} />
      </Card>
    </>}
  </Screen>;
}
const styles = StyleSheet.create({
  hero: { backgroundColor: color.navy, borderRadius: radius.large, padding: 24, gap: 20, overflow: "hidden" },
  heroCircle: { position: "absolute", right: -40, top: -61, width: 230, height: 230, borderRadius: 130, backgroundColor: "#342351" },
  heroRing: { position: "absolute", right: -4, top: -13, width: 156, height: 156, borderRadius: 90, borderWidth: 1, borderColor: "#7656AA" },
  heroTitle: { color: color.white, fontSize: 34, fontWeight: "800", letterSpacing: -1.4 },
  heroText: { color: "#DACDF5", fontSize: 15 },
  heroButton: { alignSelf: "flex-start" },
  metrics: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  metric: { flexGrow: 1, flexBasis: "29%", padding: 13, borderColor: color.border, borderWidth: 1,
    borderRadius: 15, backgroundColor: color.surface, gap: 5 },
  desktopMetric: { flexBasis: "17%" },
  metricIcon: { width: 34, height: 34, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  metricValue: { color: color.ink, fontWeight: "800", fontSize: 26 },
  metricLabel: { color: color.muted, fontSize: 12 },
  columns: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  column: { flexGrow: 1, flexBasis: 330, minWidth: 0 },
  schedule: { paddingVertical: 8, gap: 4, borderBottomColor: color.border, borderBottomWidth: StyleSheet.hairlineWidth },
  itemTitle: { fontWeight: "700", color: color.ink, fontSize: 15 },
});
