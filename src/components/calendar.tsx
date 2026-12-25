import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { color, radius } from "@/constants/theme";
import { dateParts, monthCells } from "@/utils/date";
import { Body, Button, Field, IconButton, SectionTitle, layout } from "./ui";

export type Month = { year: number; month: number };

export function monthOf(date: string): Month {
  const [year, month] = date.split("-").map(Number);
  if (year >= 1900 && year <= 9999 && month >= 1 && month <= 12) return { year, month: month - 1 };
  return monthOf(dateParts(new Date()).date);
}
export function moveMonth({ year, month }: Month, step: number) {
  const next = new Date(Date.UTC(year, month + step, 1));
  return { year: next.getUTCFullYear(), month: next.getUTCMonth() };
}
const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function CalendarGrid({ month, changeMonth, selected, select, marked }: {
  month: Month; changeMonth: (value: Month) => void; selected: string;
  select: (date: string) => void; marked?: ReadonlySet<string>;
}) {
  const display = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(Date.UTC(month.year, month.month, 1)));
  return <>
    <View style={layout.between}>
      <IconButton icon="chevron-back" label="Previous month" onPress={() => changeMonth(moveMonth(month, -1))} />
      <SectionTitle>{display}</SectionTitle>
      <IconButton icon="chevron-forward" label="Next month" onPress={() => changeMonth(moveMonth(month, 1))} />
    </View>
    <View style={styles.grid}>
      {days.map((day) => <Text key={day} style={styles.weekday}>{day}</Text>)}
      {monthCells(month.year, month.month).map((day) => {
        const active = day.key === selected;
        const dot = !!marked?.has(day.key);
        return <Pressable key={day.key} accessibilityRole="button" accessibilityState={{ selected: active }}
          accessibilityLabel={dot ? `${day.key}, scheduled posts` : day.key}
          onPress={() => select(day.key)} style={[styles.day, active && styles.daySelected]}>
          <Text style={[styles.dayText, !day.inMonth && styles.outside, active && styles.dayTextSelected]}>{day.day}</Text>
          {dot && <View style={[styles.dot, active && styles.activeDot]} />}
        </Pressable>;
      })}
    </View>
  </>;
}

const numbers = (length: number) => Array.from({ length }, (_, index) => String(index).padStart(2, "0"));
const hours = numbers(24);
const minutes = numbers(60);

export function DateTimePicker({ date, time, changeDate, changeTime }: {
  date: string; time: string; changeDate: (value: string) => void; changeTime: (value: string) => void;
}) {
  const [month, setMonth] = useState(() => monthOf(date));
  const [open, setOpen] = useState<"date" | "time" | null>(null);
  const [hour, minute] = time.split(":");
  return <>
    <Field label="Date" placeholder="YYYY-MM-DD" value={date} maxLength={10} onChangeText={changeDate}
      trailing={<IconButton icon="calendar-outline" label="Open date picker" onPress={() => { setMonth(monthOf(date)); setOpen("date"); }} />} />
    <Field label="Time" placeholder="HH:MM" value={time} maxLength={5} onChangeText={changeTime}
      trailing={<IconButton icon="time-outline" label="Open time picker" onPress={() => setOpen("time")} />} />
    <Modal transparent visible={!!open} animationType="fade" onRequestClose={() => setOpen(null)}>
      <View style={styles.scrim}><View style={styles.dialog} accessibilityViewIsModal>
        <View style={layout.between}><SectionTitle>{open === "date" ? "Choose date" : "Choose time"}</SectionTitle>
          <IconButton icon="close" label="Close picker" onPress={() => setOpen(null)} /></View>
        {open === "date" ? <CalendarGrid month={month} changeMonth={setMonth} selected={date}
          select={(value) => { changeDate(value); setOpen(null); }} /> : <>
          <View style={layout.row}>
            <TimeColumn label="Hour" values={hours} current={hour}
              onSelect={(value) => changeTime(`${value}:${minutes.includes(minute) ? minute : "00"}`)} />
            <TimeColumn label="Minute" values={minutes} current={minute}
              onSelect={(value) => changeTime(`${hours.includes(hour) ? hour : "00"}:${value}`)} />
          </View>
          <Button label="Done" onPress={() => setOpen(null)} />
        </> }
      </View></View>
    </Modal>
  </>;
}

function TimeColumn({ label, values, current, onSelect }: {
  label: string; values: string[]; current: string; onSelect: (value: string) => void;
}) {
  return <View style={layout.flex}>
    <Body subtle>{label} · {current || "00"}</Body>
    <ScrollView style={styles.timeList} nestedScrollEnabled>
      {values.map((value) => <Pressable key={value} accessibilityRole="button"
        accessibilityLabel={`${label} ${value}`} accessibilityState={{ selected: current === value }}
        onPress={() => onSelect(value)} style={[styles.timeItem, current === value && styles.daySelected]}>
        <Text style={[styles.dayText, current === value && styles.dayTextSelected]}>{value}</Text>
      </Pressable>)}
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap" },
  weekday: { width: "14.2857%", textAlign: "center", fontWeight: "700", fontSize: 12, color: color.muted, paddingVertical: 8 },
  day: { width: "14.2857%", borderRadius: 12, minHeight: 45, alignItems: "center", justifyContent: "center", gap: 3 },
  daySelected: { backgroundColor: color.primary },
  dayText: { fontSize: 15, fontWeight: "700", color: color.ink },
  outside: { color: color.muted },
  dayTextSelected: { color: color.white },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: color.primary },
  activeDot: { backgroundColor: color.white },
  timeList: { maxHeight: 200 },
  timeItem: { alignItems: "center", justifyContent: "center", minHeight: 44, borderRadius: 9 },
  scrim: { flex: 1, backgroundColor: "#160C33AA", alignItems: "center", justifyContent: "center", padding: 16 },
  dialog: { width: "100%", maxWidth: 500, borderRadius: radius.large, padding: 16, gap: 12, backgroundColor: color.surface },
});
