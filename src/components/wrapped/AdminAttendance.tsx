import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { importAttendance } from "@/lib/wrapped-admin";
import { parseAttendanceCsv, type AttendanceImportResult } from "@/lib/wrapped";

const template = "email,display_name,event_name,event_date,hours,activity,opted_into_matching\nbrother@example.com,Example Brother,Neighborhood Night,2026-01-09,3,Basketball,no\n";

export function AdminAttendance() {
  const queryClient = useQueryClient();
  const [parsed, setParsed] = useState<AttendanceImportResult | null>(null);
  const [importing, setImporting] = useState(false);

  const counts = useQuery({
    queryKey: ["wrapped-admin-counts"],
    queryFn: async () => {
      const [brothers, records] = await Promise.all([
        supabase.from("wrapped_participants").select("id", { count: "exact", head: true }),
        supabase.from("wrapped_attendance").select("id", { count: "exact", head: true }),
      ]);
      if (brothers.error || records.error) throw brothers.error ?? records.error;
      return { brothers: brothers.count ?? 0, records: records.count ?? 0 };
    },
  });

  const readFile = async (file?: File) => {
    if (!file) return;
    setParsed(parseAttendanceCsv(await file.text()));
  };

  const runImport = async () => {
    if (!parsed?.rows.length) return;
    setImporting(true);
    try {
      const result = await importAttendance(parsed.rows);
      toast(`Imported ${result.records} attendance records for ${result.brothers} brothers`);
      setParsed(null);
      queryClient.invalidateQueries({ queryKey: ["wrapped-admin-counts"] });
      queryClient.invalidateQueries({ queryKey: ["wrapped-admin-participants"] });
    } catch {
      toast("The import failed, nothing else was changed. Please try again");
    }
    setImporting(false);
  };

  return (
    <div className="space-y-4">
      <div className="wrapped-admin-panel grid grid-cols-2 gap-4 p-4 text-center">
        <div>
          <p className="wrapped-display text-5xl wrapped-accent-gold">{counts.data?.brothers ?? "–"}</p>
          <p className="mt-1 text-xs">Brothers on file</p>
        </div>
        <div>
          <p className="wrapped-display text-5xl wrapped-accent-cyan">{counts.data?.records ?? "–"}</p>
          <p className="mt-1 text-xs">Attendance records</p>
        </div>
      </div>

      <div className="wrapped-admin-panel p-4 text-sm leading-relaxed">
        <h3 className="font-bold">Upload attendance CSV</h3>
        <p className="mt-2 text-[hsl(var(--wrapped-muted))]">
          One row per brother per event, with these columns: email, display_name, event_name, event_date (YYYY-MM-DD), hours, activity. An optional opted_into_matching column (yes or no) can opt brothers into twin matching. Uploading the same row twice will not create duplicates
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <input type="file" accept=".csv,text/csv" aria-label="Attendance CSV file" onChange={(event) => readFile(event.target.files?.[0])} />
          <a className="underline underline-offset-4" href={`data:text/csv;charset=utf-8,${encodeURIComponent(template)}`} download="wrapped-attendance-template.csv">
            Download template
          </a>
        </div>

        {parsed && (
          <div className="mt-4">
            <p>{parsed.rows.length} valid rows, {parsed.errors.length} problems</p>
            {parsed.errors.length > 0 && (
              <ul className="mt-2 list-disc pl-5 text-[hsl(var(--wrapped-coral))]">
                {parsed.errors.slice(0, 10).map((error) => <li key={error}>{error}</li>)}
                {parsed.errors.length > 10 && <li>And {parsed.errors.length - 10} more</li>}
              </ul>
            )}
            <button type="button" className="wrapped-button mt-4 !min-h-0 !py-2" disabled={importing || !parsed.rows.length} onClick={runImport}>
              {importing ? "Importing..." : `Import ${parsed.rows.length} valid rows`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
