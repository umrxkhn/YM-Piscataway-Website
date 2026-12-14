import { supabase } from "@/integrations/supabase/client";
import type { AttendanceImportRow, WrappedAttendance, WrappedParticipant } from "@/lib/wrapped";

const PAGE = 1000;

function chunk<T>(items: T[], size: number) {
  const chunks: T[][] = [];
  for (let start = 0; start < items.length; start += size) chunks.push(items.slice(start, start + size));
  return chunks;
}

export async function fetchAllParticipants() {
  const all: WrappedParticipant[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase.from("wrapped_participants").select("*").order("display_name").order("id").range(from, from + PAGE - 1);
    if (error) throw error;
    all.push(...data);
    if (data.length < PAGE) return all;
  }
}

export async function fetchAllAttendance() {
  const all: Pick<WrappedAttendance, "participant_id" | "event_name" | "event_date">[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase.from("wrapped_attendance").select("participant_id,event_name,event_date").order("id").range(from, from + PAGE - 1);
    if (error) throw error;
    all.push(...data);
    if (data.length < PAGE) return all;
  }
}

export async function importAttendance(rows: AttendanceImportRow[]) {
  const people = new Map<string, { email: string; display_name: string }>();
  const optedIn = new Set<string>();
  rows.forEach((row) => {
    people.set(row.email, { email: row.email, display_name: row.display_name });
    if (row.opted_into_matching) optedIn.add(row.email);
  });

  for (const batch of chunk([...people.values()], 500)) {
    const { error } = await supabase.from("wrapped_participants").upsert(batch, { onConflict: "email" });
    if (error) throw error;
  }
  for (const batch of chunk([...optedIn], 200)) {
    const { error } = await supabase.from("wrapped_participants").update({ opted_into_matching: true }).in("email", batch);
    if (error) throw error;
  }

  const idByEmail = new Map<string, string>();
  for (const batch of chunk([...people.keys()], 200)) {
    const { data, error } = await supabase.from("wrapped_participants").select("id,email").in("email", batch);
    if (error) throw error;
    data.forEach((person) => idByEmail.set(person.email, person.id));
  }

  const attendance = rows.map((row) => ({
    participant_id: idByEmail.get(row.email)!,
    event_name: row.event_name,
    event_date: row.event_date,
    hours: row.hours,
    activity: row.activity,
  }));
  for (const batch of chunk(attendance, 500)) {
    const { error } = await supabase
      .from("wrapped_attendance")
      .upsert(batch, { onConflict: "participant_id,event_name,event_date,activity", ignoreDuplicates: true });
    if (error) throw error;
  }

  return { brothers: people.size, records: attendance.length };
}
