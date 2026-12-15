import type { ReactNode } from "react";
import type { PersonalWrapped, ResolvedWrappedSlide } from "@/lib/wrapped";

export type StoryAccent = "gold" | "cyan" | "coral" | "lime" | "violet";

export type StoryScene = {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  metric?: number | null;
  metricPrefix?: string;
  metricSuffix?: string;
  kind: "stat" | "text" | "photo" | "collage" | "closing" | "twin";
  accent: StoryAccent;
  image?: string;
  sample?: boolean;
  twinName?: string | null;
  durationMs?: number;
  footer?: ReactNode;
};

export function slidesToScenes(slides: ResolvedWrappedSlide[]): StoryScene[] {
  return slides.map((slide) => ({
    id: slide.id,
    eyebrow: slide.eyebrow,
    title: slide.title,
    description: slide.description,
    metric: slide.metric,
    metricPrefix: slide.metric_prefix,
    metricSuffix: slide.metric_suffix,
    kind: slide.slide_type as StoryScene["kind"],
    accent: slide.accent as StoryAccent,
    image: slide.resolvedImageUrl,
    sample: slide.is_sample,
  }));
}

function formatDay(value?: string | null) {
  if (!value) return "";
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric" });
}

// Only brothers in the top half see their standing, so nobody is shown a discouraging rank
export function showsStanding(data: PersonalWrapped) {
  return data.attendance_percentile != null && data.attendance_percentile <= 50;
}

// Scenes appear only for numbers the chapter actually recorded; missing ones are skipped, never estimated
export function personalToScenes(data: PersonalWrapped): StoryScene[] {
  const year = data.year ?? 2026;
  const firstName = (data.display_name ?? "Brother").split(" ")[0];
  const milestones = data.milestones ?? [];

  const scenes: StoryScene[] = [
    { id: "p-intro", kind: "text", accent: "gold", eyebrow: `Your ${year}`, title: `${firstName}, this was your year`, description: "Every Friday you showed up became part of the story" },
    { id: "p-nn", kind: "stat", accent: "gold", eyebrow: "You showed up", title: "Neighborhood Nights attended", description: data.nights_tracked ? `Out of ${data.nights_tracked} tracked nights this year` : "Each one a night of brotherhood", metric: data.nn_attended ?? 0 },
  ];

  if (data.attendance_percentage != null) {
    scenes.push({ id: "p-rate", kind: "stat", accent: "cyan", eyebrow: "Your year", title: "Of the nights, you were there", description: "Every one of them counted", metric: data.attendance_percentage, metricSuffix: "%" });
  }
  if (data.total_hours != null) {
    scenes.push({ id: "p-hours", kind: "stat", accent: "cyan", eyebrow: "Time well spent", title: "Hours spent at YM", description: "Hours of prayer, learning, food, and laughs", metric: data.total_hours });
  }
  if (showsStanding(data)) {
    scenes.push({ id: "p-percentile", kind: "text", accent: "coral", eyebrow: "Attendance", title: `Top ${data.attendance_percentile}%`, description: data.roster_size ? `Where you landed among all ${data.roster_size} brothers who came this year` : "Where you landed among every brother who attended this year" });
  }
  if (data.longest_streak != null) {
    scenes.push({ id: "p-streak", kind: "stat", accent: "lime", eyebrow: "Longest streak", title: "Weeks in a row", description: "Your longest run of back-to-back weeks", metric: data.longest_streak });
  }
  if (data.most_attended_activity) {
    scenes.push({ id: "p-activity", kind: "text", accent: "violet", eyebrow: "Most attended activity", title: data.most_attended_activity, description: "The one you never wanted to miss" });
  }
  if (data.first_nn_name) {
    scenes.push({ id: "p-first", kind: "text", accent: "gold", eyebrow: `Your first NN of ${year}`, title: data.first_nn_name, description: formatDay(data.first_nn_date) });
  }

  scenes.push({ id: "p-milestones", kind: "text", accent: "cyan", eyebrow: "Milestones", title: milestones.length ? `${milestones.length} milestone${milestones.length === 1 ? "" : "s"} unlocked` : "Your first milestone is waiting", description: milestones.join(" · ") });
  if (data.personality) {
    scenes.push({ id: "p-personality", kind: "text", accent: "coral", eyebrow: "Your YM personality", title: data.personality, description: data.personality_description ?? "" });
  }
  if (data.brotherhood_twin) {
    scenes.push({ id: "p-twin", kind: "twin", accent: "violet", eyebrow: "The reveal", title: "Who is YOUR Brotherhood Twin?", description: `${Math.round((data.twin_score ?? 0) * 100)}% of your nights overlapped`, twinName: data.brotherhood_twin, durationMs: 11000 });
  }
  scenes.push({ id: "p-closing", kind: "closing", accent: "gold", eyebrow: "Looking ahead", title: "See you in 2027", description: "More Fridays, more growth, more brotherhood, InshaAllah" });

  return scenes;
}
