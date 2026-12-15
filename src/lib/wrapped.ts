import Papa from "papaparse";
import type { Tables } from "@/integrations/supabase/types";

export type WrappedSlide = Tables<"wrapped_slides">;
export type WrappedSettings = Tables<"wrapped_settings">;
export type WrappedParticipant = Tables<"wrapped_participants">;
export type WrappedAttendance = Tables<"wrapped_attendance">;
export type WrappedPersonality = Tables<"wrapped_personalities">;
export type WrappedMatch = Tables<"wrapped_matches">;

export type ResolvedWrappedSlide = WrappedSlide & { resolvedImageUrl?: string };

export type PersonalWrapped = {
  found: boolean;
  ambiguous?: boolean;
  display_name?: string;
  opted_into_matching?: boolean;
  year?: number;
  nn_attended?: number;
  nights_tracked?: number | null;
  attendance_percentage?: number | null;
  attendance_rank?: number | null;
  roster_size?: number | null;
  live_rank?: number | null;
  roster_average?: number | null;
  total_hours?: number | null;
  attendance_percentile?: number | null;
  longest_streak?: number | null;
  most_attended_activity?: string | null;
  first_nn_name?: string | null;
  first_nn_date?: string | null;
  milestones?: string[];
  personality?: string | null;
  personality_description?: string | null;
  brotherhood_twin?: string | null;
  twin_score?: number | null;
  ranking_neighbors?: RankingNeighbor[];
  attendance_twin?: string | null;
  attendance_twin_nights?: number | null;
};

// One row of a brother's personal ranking: himself or a brother ranked right beside him
export type RankingNeighbor = { name: string; nights: number; rank: number; is_self: boolean };

export const defaultWrappedSettings: WrappedSettings = {
  id: "piscataway-2026",
  chapter_name: "YM Piscataway",
  title: "YM Piscataway Wrapped 2026",
  subtitle: "Every Friday, every halaqah, every memory. One year of brotherhood, wrapped.",
  year: 2026,
  published: true,
  sample_data: true,
  story_duration_ms: 7000,
  created_at: new Date(0).toISOString(),
  updated_at: new Date(0).toISOString(),
};

const sampleTimestamp = new Date(0).toISOString();
const sampleSlide = (
  slide: Pick<WrappedSlide, "title" | "sort_order"> & Partial<WrappedSlide>,
): WrappedSlide => ({
  id: `sample-${slide.sort_order}`,
  eyebrow: "Sample data",
  description: "",
  metric: null,
  metric_prefix: "",
  metric_suffix: "",
  slide_type: "stat",
  accent: "gold",
  image_url: null,
  image_key: null,
  is_visible: true,
  is_sample: true,
  chart: null,
  created_at: sampleTimestamp,
  updated_at: sampleTimestamp,
  ...slide,
});

export const fallbackWrappedSlides: WrappedSlide[] = [
  sampleSlide({ sort_order: 10, eyebrow: "YM Piscataway · 2026", title: "A year built together", description: "Every Friday became a story, and every story became brotherhood", slide_type: "text" }),
  sampleSlide({ sort_order: 20, title: "Neighborhood Nights hosted", description: "Fridays spent praying, learning, eating, and growing together", metric: 42 }),
  sampleSlide({ sort_order: 30, title: "Hours of brotherhood", description: "Time that turned familiar faces into lifelong friends", metric: 126, accent: "cyan" }),
  sampleSlide({ sort_order: 40, title: "Brothers who attended", description: "Different stories, one community, one unforgettable year", metric: 85, accent: "coral" }),
  sampleSlide({ sort_order: 50, title: "Halaqahs delivered", description: "Reminders that grounded us and brought us closer to our purpose", metric: 36, accent: "violet" }),
  sampleSlide({ sort_order: 60, title: "The night everyone pulled up", description: "Our most attended Neighborhood Night of the year", metric: 68, metric_suffix: " brothers", accent: "lime", eyebrow: "Sample highlight" }),
  sampleSlide({ sort_order: 70, title: "Wawa", description: "Most visited food spot", slide_type: "text", accent: "coral", eyebrow: "Sample highlight" }),
  sampleSlide({ sort_order: 80, title: "Basketball", description: "Most played sport, followed by friendly debates about the score", slide_type: "text", accent: "cyan", eyebrow: "Sample highlight" }),
  sampleSlide({ sort_order: 90, title: "Raised for the community", description: "Generosity that helped keep the mission moving", metric: 12500, metric_prefix: "$", accent: "lime" }),
  sampleSlide({ sort_order: 100, title: "Community service impact", description: "Volunteer hours dedicated to serving others", metric: 240, accent: "violet" }),
  sampleSlide({ sort_order: 110, title: "Big events. Bigger memories.", description: "Conventions, retreats, and trips that brought us even closer", slide_type: "photo", image_key: "hero-photo-1", eyebrow: "Sample memory" }),
  sampleSlide({ sort_order: 120, title: "The moments between the moments", description: "The laughs, late nights, and snapshots we will carry forward", slide_type: "collage", image_key: "hero-photo-8", accent: "coral", eyebrow: "Sample memory" }),
  sampleSlide({ sort_order: 130, title: "2027, we are just getting started", description: "More Fridays, more growth, more brotherhood, InshaAllah", slide_type: "closing", eyebrow: "Looking ahead" }),
];

export type AttendanceImportRow = {
  email: string;
  display_name: string;
  event_name: string;
  event_date: string;
  hours: number;
  activity: string;
  opted_into_matching: boolean;
};

export type AttendanceImportResult = {
  rows: AttendanceImportRow[];
  errors: string[];
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function parseBoolean(value: unknown) {
  return ["true", "yes", "y", "1"].includes(String(value ?? "").trim().toLowerCase());
}

export function parseAttendanceCsv(text: string): AttendanceImportResult {
  const parsed = Papa.parse<Record<string, unknown>>(text, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (header) => header.trim().toLowerCase().replace(/[\s-]+/g, "_"),
  });
  const required = ["email", "display_name", "event_name", "event_date", "hours", "activity"];
  const fields = parsed.meta.fields ?? [];
  const missing = required.filter((field) => !fields.includes(field));
  if (missing.length) {
    return { rows: [], errors: [`Missing required columns: ${missing.join(", ")}`] };
  }

  const rows: AttendanceImportRow[] = [];
  const errors = parsed.errors.map((error) => `Row ${(error.row ?? 0) + 2}: ${error.message}`);

  parsed.data.forEach((row, index) => {
    const line = index + 2;
    const email = String(row.email ?? "").trim().toLowerCase();
    const displayName = String(row.display_name ?? "").trim();
    const eventName = String(row.event_name ?? "").trim();
    const eventDate = String(row.event_date ?? "").trim();
    const activity = String(row.activity ?? "").trim();
    const hours = Number(row.hours);

    if (!emailPattern.test(email)) errors.push(`Row ${line}: Enter a valid email`);
    if (!displayName) errors.push(`Row ${line}: Display name is required`);
    if (!eventName) errors.push(`Row ${line}: Event name is required`);
    if (!isValidDate(eventDate)) errors.push(`Row ${line}: Use a real date in YYYY-MM-DD format`);
    if (!Number.isFinite(hours) || hours < 0 || hours > 24) errors.push(`Row ${line}: Hours must be between 0 and 24`);
    if (!activity) errors.push(`Row ${line}: Activity is required`);

    if (emailPattern.test(email) && displayName && eventName && isValidDate(eventDate) && Number.isFinite(hours) && hours >= 0 && hours <= 24 && activity) {
      rows.push({
        email,
        display_name: displayName,
        event_name: eventName,
        event_date: eventDate,
        hours,
        activity,
        opted_into_matching: parseBoolean(row.opted_into_matching),
      });
    }
  });

  return { rows, errors };
}

export type MatchParticipant = Pick<WrappedParticipant, "id" | "opted_into_matching">;
export type MatchAttendance = Pick<WrappedAttendance, "participant_id" | "event_name" | "event_date">;
export type GeneratedMatch = { participant_a_id: string; participant_b_id: string; score: number };

export function buildBrotherhoodMatches(participants: MatchParticipant[], attendance: MatchAttendance[]): GeneratedMatch[] {
  const eligible = new Set(participants.filter((participant) => participant.opted_into_matching).map((participant) => participant.id));
  const eventsByParticipant = new Map<string, Set<string>>();

  attendance.forEach((row) => {
    if (!eligible.has(row.participant_id)) return;
    const events = eventsByParticipant.get(row.participant_id) ?? new Set<string>();
    events.add(`${row.event_date}|${row.event_name.trim().toLowerCase()}`);
    eventsByParticipant.set(row.participant_id, events);
  });

  const ids = [...eligible].sort();
  const candidates: GeneratedMatch[] = [];
  for (let left = 0; left < ids.length; left += 1) {
    for (let right = left + 1; right < ids.length; right += 1) {
      const a = ids[left];
      const b = ids[right];
      const aEvents = eventsByParticipant.get(a) ?? new Set<string>();
      const bEvents = eventsByParticipant.get(b) ?? new Set<string>();
      const intersection = [...aEvents].filter((event) => bEvents.has(event)).length;
      const union = new Set([...aEvents, ...bEvents]).size;
      const score = union ? intersection / union : 0;
      if (score > 0) candidates.push({ participant_a_id: a, participant_b_id: b, score });
    }
  }

  candidates.sort((a, b) => b.score - a.score || a.participant_a_id.localeCompare(b.participant_a_id) || a.participant_b_id.localeCompare(b.participant_b_id));
  const paired = new Set<string>();
  const matches: GeneratedMatch[] = [];
  candidates.forEach((candidate) => {
    if (paired.has(candidate.participant_a_id) || paired.has(candidate.participant_b_id)) return;
    paired.add(candidate.participant_a_id);
    paired.add(candidate.participant_b_id);
    matches.push({ ...candidate, score: Math.round(candidate.score * 1000) / 1000 });
  });
  return matches;
}

export function clampStoryIndex(index: number, slideCount: number) {
  if (slideCount <= 0) return 0;
  return Math.min(Math.max(index, 0), slideCount - 1);
}

export function safeStorageFileName(name: string) {
  const extension = name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const base = name.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "photo";
  return `${base}.${extension}`;
}

export function formatWrappedMetric(value: number) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(value);
}

// How many decimals a slide's number is written with: 50 has none, 51.4 has one, 39422.38 has two
export function wrappedMetricDecimals(value: number) {
  if (Number.isInteger(value)) return 0;
  return Math.abs(value * 10 - Math.round(value * 10)) < 1e-9 ? 1 : 2;
}

// Formats a number that is still counting up, keeping the decimals of the final value so cents are never rounded away
export function formatWrappedCount(shown: number, target: number) {
  const digits = wrappedMetricDecimals(target);
  return new Intl.NumberFormat("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(shown);
}
