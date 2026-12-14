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

export function personalToScenes(data: PersonalWrapped): StoryScene[] {
  const year = data.year ?? 2026;
  const firstName = (data.display_name ?? "Brother").split(" ")[0];
  const milestones = data.milestones ?? [];
  const twinDescription = data.brotherhood_twin
    ? `${Math.round((data.twin_score ?? 0) * 100)}% of your nights overlapped`
    : data.opted_into_matching
      ? "No twin yet, your match is still out there"
      : "Ask your coordinator to add you to twin matching";

  const scenes: StoryScene[] = [
    { id: "p-intro", kind: "text", accent: "gold", eyebrow: `Your ${year}`, title: `${firstName}, this was your year`, description: "Every Friday you showed up became part of the story" },
    { id: "p-nn", kind: "stat", accent: "gold", eyebrow: "You showed up", title: "Neighborhood Nights attended", description: "Each one a night of brotherhood", metric: data.nn_attended ?? 0 },
    { id: "p-hours", kind: "stat", accent: "cyan", eyebrow: "Time well spent", title: "Hours spent at YM", description: "Hours of prayer, learning, food, and laughs", metric: data.total_hours ?? 0 },
    { id: "p-percentile", kind: "text", accent: "coral", eyebrow: "Attendance", title: `Top ${data.attendance_percentile ?? 100}%`, description: "Where you landed among every brother who attended this year" },
    { id: "p-streak", kind: "stat", accent: "lime", eyebrow: "Longest streak", title: "Weeks in a row", description: "Your longest run of back-to-back weeks", metric: data.longest_streak ?? 0 },
    { id: "p-activity", kind: "text", accent: "violet", eyebrow: "Most attended activity", title: data.most_attended_activity ?? "Still exploring", description: "The one you never wanted to miss" },
  ];

  if (data.first_nn_name) {
    scenes.push({ id: "p-first", kind: "text", accent: "gold", eyebrow: `Your first NN of ${year}`, title: data.first_nn_name, description: formatDay(data.first_nn_date) });
  }

  scenes.push(
    { id: "p-milestones", kind: "text", accent: "cyan", eyebrow: "Milestones", title: milestones.length ? `${milestones.length} milestone${milestones.length === 1 ? "" : "s"} unlocked` : "Your first milestone is waiting", description: milestones.join(" · ") },
    { id: "p-personality", kind: "text", accent: "coral", eyebrow: "Your YM personality", title: data.personality ?? "The Day One", description: data.personality_description ?? "Every meaningful journey starts with showing up" },
    { id: "p-twin", kind: "twin", accent: "violet", eyebrow: "The reveal", title: "Who is YOUR Brotherhood Twin?", description: twinDescription, twinName: data.brotherhood_twin ?? null, durationMs: 11000 },
    { id: "p-closing", kind: "closing", accent: "gold", eyebrow: "Looking ahead", title: "See you in 2027", description: "More Fridays, more growth, more brotherhood, InshaAllah" },
  );

  return scenes;
}
