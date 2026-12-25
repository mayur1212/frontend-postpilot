import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { DateTimePicker } from "@/components/calendar";
import { Body, Button, Card, Confirm, Dropdown, Failure, Field, Heading, Loading, Notice, Screen, SectionTitle, layout } from "@/components/ui";
import { color } from "@/constants/theme";
import { useAction, useResource } from "@/hooks/async";
import { postsApi, schedulesApi } from "@/services/postpilot";
import type { Frequency, Post, Schedule } from "@/types/api";
import { dateParts, deviceZone, formatDate, zoneOptions } from "@/utils/date";

const frequencies: Record<Frequency, string> = { once: "One time", daily: "Daily", weekly: "Weekly", custom: "Custom" };
const weekdayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function ScheduleScreen() {
  const { id, postId } = useLocalSearchParams<{ postId?: string; id?: string }>();
  const resource = useResource(useCallback(async () => {
    if (!postId) throw new Error("Open a post to set a publication schedule.");
    const post = await postsApi.get(postId);
    const scheduleId = id || post.scheduleId;
    const schedule = scheduleId ? await schedulesApi.get(scheduleId) : undefined;
    return { post, schedule: schedule?.isActive ? schedule : undefined };
  }, [postId, id]));
  if (resource.data) {
    return <ScheduleForm key={resource.data.schedule?.id ?? resource.data.post.id} {...resource.data} />;
  }
  return <Screen>
    <Heading title="Schedule post" back={goBack} />
    {resource.error ? <Failure message={resource.error} retry={() => void resource.refresh()} /> : <Loading label="Loading schedule…" />}
  </Screen>;
}

function goBack() {
  if (router.canGoBack()) router.back(); else router.replace("/posts");
}

function ScheduleForm({ post, schedule }: { post: Post; schedule?: Schedule }) {
  const [initial] = useState(() => {
    const zone = schedule?.timezone || deviceZone();
    const current = new Date();
    const now = dateParts(current, zone);
    const nowText = `${now.date}T${now.time}`;
    if (schedule && `${schedule.localDate}T${schedule.localTime}` > nowText) {
      return { date: schedule.localDate, time: schedule.localTime, zone };
    }
    if (schedule?.nextRunAt && new Date(schedule.nextRunAt) > current) {
      return { ...dateParts(schedule.nextRunAt, zone), zone };
    }
    return { ...dateParts(new Date(current.getTime() + 3600000), zone), zone };
  });
  const [timezone, setTimezone] = useState(initial.zone);
  const [date, setDate] = useState(initial.date);
  const [time, setTime] = useState(initial.time);
  const [frequency, setFrequency] = useState<Frequency>(schedule?.frequency || "once");
  const [interval, setInterval] = useState(String(schedule?.customInterval || 1));
  const [weekdays, setWeekdays] = useState(schedule?.selectedWeekdays || []);
  const [confirm, setConfirm] = useState(false);
  const [result, setResult] = useState<Schedule | null>(null);
  const [deleted, setDeleted] = useState(false);
  const action = useAction();

  function submit() {
    void action.run(async () => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
        throw new Error("Enter a date as YYYY-MM-DD and a 24-hour time as HH:MM.");
      }
      const localNow = dateParts(new Date(), timezone);
      if (`${date}T${time}` <= `${localNow.date}T${localNow.time}`) throw new Error("Choose a date and time in the future.");
      if (frequency === "custom" && (!/^\d+$/.test(interval) || Number(interval) < 1 || Number(interval) > 52)) {
        throw new Error("Enter an interval from 1 to 52.");
      }
      const saved = await schedulesApi.save(post.id, {
        localDate: date, localTime: time, timezone, frequency,
        ...(frequency === "custom" ? { customInterval: Number(interval), selectedWeekdays: weekdays } : {}),
      }, schedule?.id);
      setResult(saved);
    });
  }

  if (result || deleted) return <Screen>
    <Heading title={deleted ? "Schedule cancelled" : "Post scheduled"} />
    <Notice kind="success" message={deleted ? `The schedule for “${post.title}” was removed.` : `“${post.title}” was scheduled.`} />
    {result?.nextRunAt && <Card><SectionTitle>Next publication</SectionTitle>
      <Body>{formatDate(result.nextRunAt, result.timezone)} · {result.timezone}</Body>
    </Card>}
    <Button label="View my posts" onPress={() => router.replace("/posts")} />
    <Button label="Open calendar" variant="secondary" onPress={() => router.replace("/calendar")} />
  </Screen>;

  return <Screen>
    <Heading title={schedule ? "Edit schedule" : "Schedule post"} subtitle={post.title} back={goBack} />
    <Card>
      <DateTimePicker date={date} time={time} changeDate={setDate} changeTime={setTime} />
      <Dropdown label="Time zone" value={timezone} values={zoneOptions(timezone)} onChange={setTimezone} search />
      <Dropdown label="Frequency" value={frequencies[frequency]} values={Object.values(frequencies)}
        onChange={(value) => {
          const match = (Object.keys(frequencies) as Frequency[]).find((key) => frequencies[key] === value);
          if (match) setFrequency(match);
        }} />
      {frequency === "custom" && <>
        <Field label={weekdays.length ? "Interval in weeks" : "Interval in days"} value={interval} onChangeText={setInterval}
          maxLength={2} keyboardType="number-pad" />
        <Body subtle>Select weekdays to repeat by week. The first date must fall on a selected weekday.</Body>
        <View style={layout.wrap}>{weekdayLabels.map((label, index) => {
          const day = index + 1;
          const selected = weekdays.includes(day);
          return <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected }}
            onPress={() => setWeekdays(selected ? weekdays.filter((value) => value !== day) : [...weekdays, day])}
            style={[styles.day, selected && styles.selected]}>
            <Text style={[styles.dayText, selected && styles.active]}>{label}</Text>
          </Pressable>;
        })}</View>
      </>}
    </Card>
    <Card><SectionTitle>Publication schedule</SectionTitle>
      <Body>{date} at {time} · {timezone}</Body>
      <Body subtle>{frequency === "custom"
        ? `Every ${interval || "…"} ${weekdays.length ? "week(s)" : "day(s)"}${weekdays.length
          ? ` on ${[...weekdays].sort().map((day) => weekdayLabels[day - 1]).join(", ")}` : ""}`
        : frequencies[frequency]}</Body>
      <Notice message={action.error} />
      <Button label={schedule ? "Save schedule" : "Confirm schedule"} icon="calendar-outline" busy={action.busy} onPress={submit} />
      {schedule && <Button label="Cancel schedule" variant="danger" icon="trash-outline" disabled={action.busy} onPress={() => setConfirm(true)} />}
    </Card>
    <Confirm open={confirm} title="Cancel this schedule?" detail="Future publication for this schedule will stop."
      action="Cancel schedule" onCancel={() => setConfirm(false)} onConfirm={() => {
        setConfirm(false);
        void action.run(async () => {
          if (!schedule) return;
          await schedulesApi.remove(schedule.id);
          setDeleted(true);
        });
      }} busy={action.busy} />
  </Screen>;
}
const styles = StyleSheet.create({
  day: { borderRadius: 16, backgroundColor: color.lavender, minHeight: 44, minWidth: 45, paddingHorizontal: 10,
    alignItems: "center", justifyContent: "center" },
  selected: { backgroundColor: color.primary },
  dayText: { color: color.primaryDark, fontSize: 12, fontWeight: "700" },
  active: { color: color.white },
});
