import { describe, expect, it } from "vitest";
import { buildBrotherhoodMatches, clampStoryIndex, parseAttendanceCsv } from "@/lib/wrapped";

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
