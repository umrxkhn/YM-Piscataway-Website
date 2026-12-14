import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { fetchAllAttendance, fetchAllParticipants } from "@/lib/wrapped-admin";
import { buildBrotherhoodMatches, type WrappedPersonality } from "@/lib/wrapped";

function PersonalityRow({ personality, onChanged }: { personality: WrappedPersonality; onChanged: () => void }) {
  const [draft, setDraft] = useState(personality);
  const set = (patch: Partial<WrappedPersonality>) => setDraft((current) => ({ ...current, ...patch }));

  const save = async () => {
    const { error } = await supabase
      .from("wrapped_personalities")
      .update({ name: draft.name, description: draft.description, activity_keyword: draft.activity_keyword, min_attendance: draft.min_attendance, is_active: draft.is_active })
      .eq("id", personality.id);
    toast(error ? "Could not save this personality" : "Personality saved");
    onChanged();
  };
  const remove = async () => {
    if (!window.confirm(`Delete "${personality.name}"?`)) return;
    const { error } = await supabase.from("wrapped_personalities").delete().eq("id", personality.id);
    if (error) toast("Could not delete this personality");
    onChanged();
  };

  return (
    <div className="wrapped-admin-panel grid gap-3 p-4 sm:grid-cols-2">
      <label className="text-xs">Name
        <input className="wrapped-admin-field mt-1" value={draft.name} onChange={(event) => set({ name: event.target.value })} />
      </label>
      <label className="text-xs">Description
        <input className="wrapped-admin-field mt-1" value={draft.description} onChange={(event) => set({ description: event.target.value })} />
      </label>
      <label className="text-xs">Favorite activity contains (leave empty for any)
        <input className="wrapped-admin-field mt-1" value={draft.activity_keyword} onChange={(event) => set({ activity_keyword: event.target.value })} />
      </label>
      <label className="text-xs">Minimum nights attended
        <input className="wrapped-admin-field mt-1" type="number" min={0} value={draft.min_attendance} onChange={(event) => set({ min_attendance: Math.max(0, Number(event.target.value)) })} />
      </label>
      <div className="flex flex-wrap items-center gap-4 text-xs sm:col-span-2">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={draft.is_active} onChange={(event) => set({ is_active: event.target.checked })} /> Active
        </label>
        <button type="button" className="ml-auto underline underline-offset-4" onClick={remove}>Delete</button>
        <button type="button" className="wrapped-button !min-h-0 !py-2" onClick={save}>Save</button>
      </div>
    </div>
  );
}

export function AdminPersonalities() {
  const queryClient = useQueryClient();
  const { data = [], isLoading } = useQuery({
    queryKey: ["wrapped-admin-personalities"],
    queryFn: async () => {
      const { data: rows, error } = await supabase.from("wrapped_personalities").select("*").order("sort_order").order("id");
      if (error) throw error;
      return rows;
    },
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["wrapped-admin-personalities"] });

  const add = async () => {
    const { error } = await supabase.from("wrapped_personalities").insert({ name: `New personality ${data.length + 1}`, sort_order: (data.length + 1) * 10 });
    if (error) toast("Could not add a personality");
    refresh();
  };

  if (isLoading) return <p>Loading personalities...</p>;
  return (
    <div className="space-y-4">
      <p className="text-sm text-[hsl(var(--wrapped-muted))]">
        Each brother gets the first matching personality. Ones tied to a favorite activity are checked first, then the highest attendance requirement
      </p>
      <button type="button" className="wrapped-button !min-h-0 !py-2" onClick={add}>Add personality</button>
      {data.map((personality) => <PersonalityRow key={personality.id} personality={personality} onChanged={refresh} />)}
    </div>
  );
}

export function AdminTwins() {
  const queryClient = useQueryClient();
  const [working, setWorking] = useState(false);
  const participants = useQuery({ queryKey: ["wrapped-admin-participants"], queryFn: fetchAllParticipants });
  const matches = useQuery({
    queryKey: ["wrapped-admin-matches"],
    queryFn: async () => {
      const { data, error } = await supabase.from("wrapped_matches").select("*").order("score", { ascending: false }).order("id");
      if (error) throw error;
      return data;
    },
  });
  const people = participants.data ?? [];
  const nameOf = (id: string) => people.find((person) => person.id === id)?.display_name ?? "Unknown";
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["wrapped-admin-participants"] });
    queryClient.invalidateQueries({ queryKey: ["wrapped-admin-matches"] });
  };

  const generate = async () => {
    if (!window.confirm("Replace all current twin matches with newly generated ones?")) return;
    setWorking(true);
    try {
      const [freshPeople, attendance] = await Promise.all([fetchAllParticipants(), fetchAllAttendance()]);
      const generated = buildBrotherhoodMatches(freshPeople, attendance);
      const cleared = await supabase.from("wrapped_matches").delete().gte("score", 0);
      if (cleared.error) throw cleared.error;
      if (generated.length) {
        const inserted = await supabase.from("wrapped_matches").insert(generated);
        if (inserted.error) throw inserted.error;
      }
      toast(`Created ${generated.length} twin matches`);
    } catch {
      toast("Could not generate matches, please try again");
    }
    setWorking(false);
    refresh();
  };

  const setOptIn = async (id: string, optIn: boolean) => {
    const { error } = await supabase.from("wrapped_participants").update({ opted_into_matching: optIn }).eq("id", id);
    if (error) toast("Could not update this brother");
    refresh();
  };
  const removeMatch = async (id: string) => {
    const { error } = await supabase.from("wrapped_matches").delete().eq("id", id);
    if (error) toast("Could not remove this match");
    refresh();
  };

  return (
    <div className="space-y-4">
      <div className="wrapped-admin-panel p-4 text-sm">
        <h3 className="font-bold">Twin matches</h3>
        <p className="mt-2 text-[hsl(var(--wrapped-muted))]">
          Matches pair brothers who attended the most of the same events. Only brothers who opted in are included, and each brother gets one twin
        </p>
        <button type="button" className="wrapped-button mt-4 !min-h-0 !py-2" disabled={working} onClick={generate}>
          {working ? "Generating..." : "Generate matches"}
        </button>
        <ul className="mt-4 space-y-2">
          {(matches.data ?? []).map((match) => (
            <li key={match.id} className="flex items-center justify-between gap-3 border-t border-[hsl(var(--wrapped-foreground)/0.1)] pt-2">
              <span>{nameOf(match.participant_a_id)} and {nameOf(match.participant_b_id)} · {Math.round(match.score * 100)}% overlap</span>
              <button type="button" className="underline underline-offset-4" onClick={() => removeMatch(match.id)}>Remove</button>
            </li>
          ))}
          {matches.data?.length === 0 && <li className="text-[hsl(var(--wrapped-muted))]">No matches yet</li>}
        </ul>
      </div>

      <div className="wrapped-admin-panel p-4 text-sm">
        <h3 className="font-bold">Brothers and matching choice</h3>
        {participants.isLoading && <p className="mt-2">Loading brothers...</p>}
        {people.length === 0 && !participants.isLoading && <p className="mt-2 text-[hsl(var(--wrapped-muted))]">No brothers yet, upload attendance first</p>}
        <ul className="mt-3 max-h-96 space-y-2 overflow-y-auto">
          {people.map((person) => (
            <li key={person.id} className="flex items-center justify-between gap-3">
              <span className="min-w-0 truncate">{person.display_name} <span className="text-[hsl(var(--wrapped-muted))]">{person.email}</span></span>
              <label className="flex shrink-0 items-center gap-2 text-xs">
                <input type="checkbox" checked={person.opted_into_matching} onChange={(event) => setOptIn(person.id, event.target.checked)} /> Opted in
              </label>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
