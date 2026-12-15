import { describe, expect, it } from "vitest";
import { parseSceneChart, personalToScenes } from "@/lib/wrapped-scenes";
import { buildBrotherhoodMatches, clampStoryIndex, formatWrappedCount, parseAttendanceCsv } from "@/lib/wrapped";

describe("attendance CSV import", () => {
  it("accepts valid rows and normalizes the email", () => {
    const result = parseAttendanceCsv(
      "email,display_name,event_name,event_date,hours,activity,opted_into_matching\n Ali@Example.com ,Ali,NN 1,2026-01-09,2.5,Basketball,yes\n",
    );
    expect(result.errors).toEqual([]);
    expect(result.rows).toEqual([
      { email: "ali@example.com", display_name: "Ali", event_name: "NN 1", event_date: "2026-01-09", hours: 2.5, activity: "Basketball", opted_into_matching: true },
    ]);
  });

  it("rejects rows with a bad email, date or hours", () => {
    const result = parseAttendanceCsv(
      "email,display_name,event_name,event_date,hours,activity\nnot-an-email,Ali,NN 1,2026-01-09,2,Halaqah\nali@example.com,Ali,NN 1,2026-02-31,2,Halaqah\nali@example.com,Ali,NN 1,2026-01-09,30,Halaqah\n",
    );
    expect(result.rows).toHaveLength(0);
    expect(result.errors).toHaveLength(3);
  });

  it("reports missing columns", () => {
    const result = parseAttendanceCsv("email,event_name\nali@example.com,NN 1\n");
    expect(result.rows).toHaveLength(0);
    expect(result.errors[0]).toContain("display_name");
  });
});

describe("brotherhood twin matching", () => {
  const nights = (id: string, dates: string[]) => dates.map((event_date) => ({ participant_id: id, event_name: "NN", event_date }));

  it("only matches brothers who both opted in", () => {
    const matches = buildBrotherhoodMatches(
      [
        { id: "a", opted_into_matching: true },
        { id: "b", opted_into_matching: false },
        { id: "c", opted_into_matching: true },
      ],
      [...nights("a", ["2026-01-02", "2026-01-09"]), ...nights("b", ["2026-01-02", "2026-01-09"]), ...nights("c", ["2026-01-09"])],
    );
    expect(matches).toEqual([{ participant_a_id: "a", participant_b_id: "c", score: 0.5 }]);
  });

  it("pairs each brother with the most similar attendance, once", () => {
    const matches = buildBrotherhoodMatches(
      ["a", "b", "c"].map((id) => ({ id, opted_into_matching: true })),
      [...nights("a", ["2026-01-02", "2026-01-09"]), ...nights("b", ["2026-01-02", "2026-01-09"]), ...nights("c", ["2026-01-09"])],
    );
    expect(matches).toEqual([{ participant_a_id: "a", participant_b_id: "b", score: 1 }]);
  });
});

describe("slideshow navigation", () => {
  it("stays within the first and last slide", () => {
    expect(clampStoryIndex(-1, 5)).toBe(0);
    expect(clampStoryIndex(9, 5)).toBe(4);
    expect(clampStoryIndex(2, 5)).toBe(2);
  });
});

describe("personal Wrapped scenes", () => {
  const base = { found: true, display_name: "Ali Khan", year: 2026, nn_attended: 30, nights_tracked: 45, attendance_percentage: 66.7, roster_size: 172, milestones: ["Five Fridays strong"], personality: "The Regular", total_hours: null, longest_streak: null, most_attended_activity: null, first_nn_name: null, brotherhood_twin: null };

  it("never shows hours, streak, activity, first night or twin when they were not recorded", () => {
    const ids = personalToScenes({ ...base, attendance_percentile: 14 }).map((scene) => scene.id);
    expect(ids).toEqual(["p-intro", "p-nn", "p-rate", "p-percentile", "p-personality", "p-closing"]);
  });

  it("shows the hours slide with the hours it was given, 6 per night", () => {
    const hours = personalToScenes({ ...base, attendance_percentile: 14, total_hours: 30 * 6 }).find((scene) => scene.id === "p-hours");
    expect(hours?.metric).toBe(180);
  });

  it("shows attendance standing only to the top half", () => {
    const ids = (percentile: number) => personalToScenes({ ...base, attendance_percentile: percentile }).map((scene) => scene.id);
    expect(ids(50)).toContain("p-percentile");
    expect(ids(52.9)).not.toContain("p-percentile");
  });

  it("never shows a milestones slide", () => {
    expect(personalToScenes({ ...base, attendance_percentile: 14 }).map((scene) => scene.id)).not.toContain("p-milestones");
  });

  it("shows the brother in first place as #1 instead of a percentage", () => {
    const first = personalToScenes({ ...base, nn_attended: 45, attendance_percentile: 0.6, live_rank: 1 }).find((scene) => scene.id === "p-percentile");
    expect(first?.title).toBe("#1 in attendance");
    expect(first?.description).toContain("Perfect attendance");
    const second = personalToScenes({ ...base, nn_attended: 43, attendance_percentile: 1.2, live_rank: 2 }).find((scene) => scene.id === "p-percentile");
    expect(second?.title).toBe("Top 1.2%");
  });

  it("compares a brother with the average only when he is above it", () => {
    const ids = (nn_attended: number) => personalToScenes({ ...base, nn_attended, roster_average: 14.5 }).map((scene) => scene.id);
    expect(ids(30)).toContain("p-compare");
    expect(ids(14)).not.toContain("p-compare");
  });
});

describe("slide charts", () => {
  it("ignores anything that is not a known chart", () => {
    expect(parseSceneChart(null)).toBeUndefined();
    expect(parseSceneChart({ type: "radar", items: [] })).toBeUndefined();
    expect(parseSceneChart({ type: "bars", items: "nope" })).toBeUndefined();
    expect(parseSceneChart({ type: "bars", items: [{ label: "MCMC", value: 13 }] })?.items).toHaveLength(1);
  });
});

describe("slide numbers", () => {
  it("shows money to the cent and keeps whole numbers whole", () => {
    expect(formatWrappedCount(39422.38, 39422.38)).toBe("39,422.38");
    expect(formatWrappedCount(51.4, 51.4)).toBe("51.4");
    expect(formatWrappedCount(438, 438)).toBe("438");
  });
});
