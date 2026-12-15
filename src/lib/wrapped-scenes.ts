import type { ReactNode } from "react";
import type { PersonalWrapped, ResolvedWrappedSlide } from "@/lib/wrapped";

export type StoryAccent = "gold" | "cyan" | "coral" | "lime" | "violet";

export type SceneChartItem = { label: string; value?: number; display?: string; rank?: number };

export type SceneChart = {
  type: "bars" | "tiles" | "split" | "chips" | "dots" | "ring" | "columns" | "ladder" | "pie";
  heading?: string;
  ranked?: boolean;
  items?: SceneChartItem[];
  filled?: number;
  total?: number;
  value?: number;
  display?: string;
  active?: string;
};

const chartTypes = ["bars", "tiles", "split", "chips", "dots", "ring", "columns", "ladder", "pie"];

// Slides store their chart as free-form JSON, so anything that is not a known chart is ignored
export function parseSceneChart(value: unknown): SceneChart | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const chart = value as SceneChart;
  if (!chartTypes.includes(chart.type)) return undefined;
  if (chart.items !== undefined && !Array.isArray(chart.items)) return undefined;
  return chart;
}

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
  chart?: SceneChart;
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
    chart: parseSceneChart(slide.chart),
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

// The brother in first place sees "#1" rather than a percentage, which could never read better than his place
export function standingTitle(data: PersonalWrapped) {
  return data.live_rank === 1 ? "#1 in attendance" : `Top ${data.attendance_percentile}%`;
}

// The owner's personality tiers, by share of tracked nights attended
export const personalityTiers: SceneChartItem[] = [
  { label: "The Never Misses", display: "95 to 100%" },
  { label: "The Day One", display: "80 to 94%" },
  { label: "The Regular", display: "60 to 79%" },
  { label: "The Silent Supporter", display: "40 to 59%" },
  { label: "The Part-Time Pull Up", display: "20 to 39%" },
  { label: "The Special Appearance", display: "0 to 19%" },
];

// The comparison with the average brother is only shown to brothers above it, for the same reason
export function showsComparison(data: PersonalWrapped) {
  return data.roster_average != null && (data.nn_attended ?? 0) > data.roster_average;
}

// Scenes appear only for numbers the chapter actually recorded; missing ones are skipped, never estimated
export function personalToScenes(data: PersonalWrapped): StoryScene[] {
  const year = data.year ?? 2026;
  const firstName = (data.display_name ?? "Brother").split(" ")[0];

  const scenes: StoryScene[] = [
    { id: "p-intro", kind: "text", accent: "gold", eyebrow: `Your ${year}`, title: `${firstName}, this was your year`, description: "Every Friday you showed up became part of the story" },
    { id: "p-nn", kind: "stat", accent: "gold", eyebrow: "You showed up", title: "Neighborhood Nights attended", description: data.nights_tracked ? `Out of ${data.nights_tracked} nights this year` : "Each one a night of brotherhood", metric: data.nn_attended ?? 0, chart: data.nights_tracked ? { type: "dots", heading: "Your year, night by night", filled: data.nn_attended ?? 0, total: data.nights_tracked } : undefined },
  ];

  if (data.attendance_percentage != null) {
    scenes.push({ id: "p-rate", kind: "stat", accent: "cyan", eyebrow: "Your year", title: "Of the nights, you were there", description: "Every one of them counted", metric: data.attendance_percentage, metricSuffix: "%", chart: { type: "ring", value: data.attendance_percentage, display: data.nights_tracked ? `${data.nn_attended ?? 0} of ${data.nights_tracked}` : undefined } });
  }
  if (data.total_hours != null) {
    scenes.push({ id: "p-hours", kind: "stat", accent: "cyan", eyebrow: "Time well spent", title: "Hours spent at YM", description: "About six hours a night of prayer, learning, food, and laughs", metric: data.total_hours });
  }
  if (showsStanding(data)) {
    const perfect = data.live_rank === 1 && data.nights_tracked != null && data.nn_attended === data.nights_tracked;
    scenes.push({
      id: "p-percentile",
      kind: "text",
      accent: "coral",
      eyebrow: "Attendance",
      title: standingTitle(data),
      description: perfect
        ? `Perfect attendance, all ${data.nights_tracked} nights, more than any other brother this year`
        : data.roster_size
          ? `Where you landed among all ${data.roster_size} brothers who came this year`
          : "Where you landed among every brother who attended this year",
      chart: data.live_rank && data.roster_size ? { type: "tiles", heading: "Your standing", items: [{ label: "Your place", display: `#${data.live_rank}` }, { label: "Brothers this year", display: String(data.roster_size) }] } : undefined,
    });
  }
  const neighbors = data.ranking_neighbors ?? [];
  const self = neighbors.find((row) => row.is_self);
  // Every brother sees his place with the three brothers above and below him (owner's choice)
  if (self && neighbors.length > 1) {
    scenes.push({
      id: "p-ranking",
      kind: "text",
      accent: "gold",
      eyebrow: "Where you stand",
      title: `#${self.rank}${data.roster_size ? ` of ${data.roster_size}` : ""}`,
      description: "Your place in attendance, with the brothers right around you",
      chart: {
        type: "bars",
        heading: "Nights attended",
        ranked: true,
        active: "You",
        items: neighbors.map((row) => ({ label: row.is_self ? "You" : row.name, value: row.nights, rank: row.rank })),
      },
    });
  }
  if (showsComparison(data)) {
    scenes.push({ id: "p-compare", kind: "text", accent: "gold", eyebrow: "You and the chapter", title: "Above the average", description: `The average brother came to ${data.roster_average} nights this year`, chart: { type: "bars", heading: "Nights attended", items: [{ label: "You", value: data.nn_attended ?? 0 }, { label: "Average brother", value: data.roster_average ?? 0 }] } });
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

  if (data.personality) {
    scenes.push({ id: "p-personality", kind: "text", accent: "coral", eyebrow: "Your YM personality", title: data.personality, description: data.personality_description ?? "", chart: personalityTiers.some((tier) => tier.label === data.personality) ? { type: "ladder", heading: "The six YM personalities", items: personalityTiers, active: data.personality } : undefined });
  }
  if (data.brotherhood_twin) {
    scenes.push({ id: "p-twin", kind: "twin", accent: "violet", eyebrow: "The reveal", title: "Who is YOUR Brotherhood Twin?", description: `${Math.round((data.twin_score ?? 0) * 100)}% of your nights overlapped`, twinName: data.brotherhood_twin, durationMs: 11000 });
  }
  // Only yearly totals exist, so the twin is the brother with the closest total, and the slide says exactly that
  if (data.attendance_twin && data.attendance_twin_nights != null) {
    const mine = data.nn_attended ?? 0;
    const same = data.attendance_twin_nights === mine;
    scenes.push({
      id: "p-attendance-twin",
      kind: "twin",
      accent: "violet",
      eyebrow: "The reveal",
      title: "Your YM twin",
      description: same
        ? `You both came to ${mine} ${mine === 1 ? "night" : "nights"} this year`
        : `You came to ${mine} ${mine === 1 ? "night" : "nights"}, he came to ${data.attendance_twin_nights}, the closest to you of any brother`,
      twinName: data.attendance_twin,
      durationMs: 11000,
    });
  }
  scenes.push({ id: "p-thanks", kind: "text", accent: "gold", eyebrow: "You belong here", title: `${firstName}, YM wouldn’t be the same without you`, description: "Thank you for being part of our brotherhood" });
  scenes.push({ id: "p-closing", kind: "closing", accent: "gold", eyebrow: "Looking ahead", title: "See you in 2027", description: "More Fridays, more growth, more brotherhood, InshaAllah" });

  return scenes;
}
