import { router } from "expo-router";
import { useCallback, useState } from "react";
import { CalendarGrid, Month, monthOf } from "@/components/calendar";
import { Body, Button, Card, Empty, Failure, Heading, Loading, Screen, SectionTitle, StatusBadge, layout } from "@/components/ui";
import { useResource } from "@/hooks/async";
import { schedulesApi } from "@/services/postpilot";
import { dateParts, deviceZone, formatDate, monthCells } from "@/utils/date";
import { View } from "react-native";

function localMidnight(day: string, next = 0) {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date + next).toISOString();
}

export default function Calendar() {
  const zone = deviceZone();
  const [date, setDate] = useState(() => dateParts(new Date()).date);
  const [month, setMonth] = useState(() => monthOf(date));
  const { year, month: monthNumber } = month;
  const resource = useResource(useCallback(() => {
    const days = monthCells(year, monthNumber);
    return schedulesApi.calendar(localMidnight(days[0].key), localMidnight(days[41].key, 1));
  }, [year, monthNumber]), 30000);
  const marked = new Set(resource.data?.map((item) => dateParts(item.occurrenceAt).date));
  const entries = resource.data?.filter((item) => dateParts(item.occurrenceAt).date === date);
  function changeMonth(value: Month) {
    setMonth(value);
    setDate(`${value.year}-${String(value.month + 1).padStart(2, "0")}-01`);
  }
  return <Screen wide refreshing={resource.loading && !!resource.data} onRefresh={() => void resource.refresh()}>
    <Heading title="Calendar" subtitle={`Times shown in ${zone}`} />
    <Card><CalendarGrid month={month} changeMonth={changeMonth} selected={date} select={setDate} marked={marked} /></Card>
    <SectionTitle>{date}</SectionTitle>
    {resource.error && <Failure message={resource.error} retry={() => void resource.refresh()} />}
    {resource.loading && <Loading label="Loading calendar…" />}
    {!resource.loading && entries?.length === 0 && <Empty title="No scheduled posts on this date" icon="calendar-outline" />}
    {!!entries?.length && entries.map((item) => <Card key={`${item.id}-${item.occurrenceAt}`}>
      <View style={layout.between}><View style={layout.flex}><SectionTitle>{item.title}</SectionTitle></View>
        <StatusBadge status={item.postStatus} /></View>
      <Body subtle>{formatDate(item.occurrenceAt)}</Body>
      <Button label="Manage schedule" variant="secondary"
        onPress={() => router.push({ pathname: "/schedule", params: { postId: item.postId, id: item.id } })} />
      <Button label="View post" variant="quiet" onPress={() => router.push({ pathname: "/post/[id]", params: { id: item.postId } })} />
    </Card>)}
  </Screen>;
}
