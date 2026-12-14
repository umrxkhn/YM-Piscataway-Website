import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { AdminAttendance } from "@/components/wrapped/AdminAttendance";
import { AdminPersonalities, AdminTwins } from "@/components/wrapped/AdminPeople";
import { AdminSlides } from "@/components/wrapped/AdminSlides";
import WrappedPlayer from "@/components/wrapped/WrappedPlayer";
import { sendWrappedVerification, useWrappedUser } from "@/hooks/use-wrapped-user";
import { supabase } from "@/integrations/supabase/client";
import { resolveWrappedSlides } from "@/lib/wrapped-assets";
import { slidesToScenes, type StoryScene } from "@/lib/wrapped-scenes";
import type { WrappedSettings } from "@/lib/wrapped";
import "@/wrapped.css";

const tabs = ["Overview", "Slides", "Attendance", "Personalities", "Twins"] as const;
type Tab = (typeof tabs)[number];

function AdminSignIn() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSending(true);
    const { error } = await sendWrappedVerification(email, "/admin/wrapped");
    setSending(false);
    if (error) toast("We could not send the sign-in email, please try again in a minute");
    else setSent(true);
  };

  return (
    <div className="mx-auto max-w-md px-5 py-24 text-center">
      <h1 className="wrapped-display text-6xl">Wrapped Admin</h1>
      {sent ? (
        <p className="mt-6">Check your inbox and open the sign-in link to continue</p>
      ) : (
        <form onSubmit={submit} className="mt-8 flex flex-col gap-3">
          <input type="email" required aria-label="Administrator email" placeholder="Administrator email" className="wrapped-input" value={email} onChange={(event) => setEmail(event.target.value)} />
          <button type="submit" className="wrapped-button" disabled={sending}>{sending ? "Sending..." : "Email me a sign-in link"}</button>
        </form>
      )}
    </div>
  );
}

function Overview({ onPreview }: { onPreview: () => void }) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<WrappedSettings | null>(null);
  const settings = useQuery({
    queryKey: ["wrapped-admin-settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("wrapped_settings").select("*").eq("id", "piscataway-2026").single();
      if (error) throw error;
      return data;
    },
  });
  useEffect(() => {
    if (settings.data) setDraft(settings.data);
  }, [settings.data]);

  if (settings.isError) return <p>Could not load the settings, please refresh</p>;
  if (!draft) return <p>Loading settings...</p>;
  const set = (patch: Partial<WrappedSettings>) => setDraft({ ...draft, ...patch });

  const save = async (patch: Partial<WrappedSettings> = {}) => {
    const next = { ...draft, ...patch };
    const { error } = await supabase
      .from("wrapped_settings")
      .update({ title: next.title, subtitle: next.subtitle, published: next.published, sample_data: next.sample_data, story_duration_ms: next.story_duration_ms })
      .eq("id", draft.id);
    if (error) {
      toast("Could not save the settings");
      return;
    }
    toast("Settings saved");
    queryClient.invalidateQueries({ queryKey: ["wrapped-admin-settings"] });
    queryClient.invalidateQueries({ queryKey: ["wrapped-public"] });
  };

  return (
    <div className="space-y-4">
      <div className="wrapped-admin-panel flex flex-wrap items-center justify-between gap-4 p-4">
        <div>
          <p className="font-bold">{draft.published ? "Wrapped is published" : "Wrapped is unpublished"}</p>
          <p className="text-sm text-[hsl(var(--wrapped-muted))]">
            {draft.published ? "Anyone can play the slideshow and brothers can unlock their own" : "Visitors see a coming soon message"}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="wrapped-button wrapped-button--ghost !min-h-0 !py-2" onClick={onPreview}>Preview Wrapped</button>
          <button type="button" className="wrapped-button !min-h-0 !py-2" onClick={() => save({ published: !draft.published })}>
            {draft.published ? "Unpublish" : "Publish"}
          </button>
        </div>
      </div>

      <div className="wrapped-admin-panel grid gap-3 p-4">
        <label className="text-xs">Title
          <input className="wrapped-admin-field mt-1" value={draft.title} onChange={(event) => set({ title: event.target.value })} />
        </label>
        <label className="text-xs">Subtitle
          <textarea className="wrapped-admin-field mt-1" rows={2} value={draft.subtitle} onChange={(event) => set({ subtitle: event.target.value })} />
        </label>
        <label className="text-xs">Seconds per slide
          <input
            className="wrapped-admin-field mt-1"
            type="number"
            min={3}
            max={15}
            value={draft.story_duration_ms / 1000}
            onChange={(event) => set({ story_duration_ms: Math.min(15, Math.max(3, Number(event.target.value))) * 1000 })}
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={draft.sample_data} onChange={(event) => set({ sample_data: event.target.checked })} />
          Show the sample data notice on the Wrapped page
        </label>
        <button type="button" className="wrapped-button justify-self-start !min-h-0 !py-2" onClick={() => save()}>Save settings</button>
      </div>
    </div>
  );
}

const WrappedAdmin = () => {
  const { user, loading } = useWrappedUser();
  const [tab, setTab] = useState<Tab>("Overview");
  const [preview, setPreview] = useState<StoryScene[] | null>(null);

  const admin = useQuery({
    queryKey: ["wrapped-is-admin", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("has_role", { _user_id: user!.id, _role: "admin" });
      if (error) throw error;
      return Boolean(data);
    },
  });

  const openPreview = async () => {
    const { data, error } = await supabase.from("wrapped_slides").select("*").eq("is_visible", true).order("sort_order").order("id");
    if (error || !data.length) {
      toast("There are no visible slides to preview");
      return;
    }
    setPreview(slidesToScenes(await resolveWrappedSlides(data)));
  };

  let content: React.ReactNode;
  if (loading || (user && admin.isLoading)) {
    content = <p className="px-5 py-24 text-center">Checking access...</p>;
  } else if (!user) {
    content = <AdminSignIn />;
  } else if (!admin.data) {
    content = (
      <div className="mx-auto max-w-md px-5 py-24 text-center">
        <h1 className="wrapped-display text-6xl">No access</h1>
        <p className="mt-6">{user.email} is not a Wrapped administrator</p>
        <button type="button" className="wrapped-button wrapped-button--ghost mt-6" onClick={() => supabase.auth.signOut()}>Sign out</button>
      </div>
    );
  } else {
    content = (
      <div className="mx-auto max-w-4xl px-5 py-10">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.28em] text-[hsl(var(--wrapped-muted))]">YM Piscataway</p>
            <h1 className="wrapped-display mt-2 text-6xl">Wrapped Admin</h1>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <Link to="/wrapped" className="underline underline-offset-4">View Wrapped page</Link>
            <button type="button" className="underline underline-offset-4" onClick={() => supabase.auth.signOut()}>Sign out</button>
          </div>
        </header>

        <nav className="mt-8 flex gap-2 overflow-x-auto pb-2" aria-label="Admin sections">
          {tabs.map((name) => (
            <button
              key={name}
              type="button"
              aria-current={tab === name ? "page" : undefined}
              className={`wrapped-button !min-h-0 shrink-0 !py-2 ${tab === name ? "" : "wrapped-button--ghost"}`}
              onClick={() => setTab(name)}
            >
              {name}
            </button>
          ))}
        </nav>

        <div className="mt-6">
          {tab === "Overview" && <Overview onPreview={openPreview} />}
          {tab === "Slides" && <AdminSlides />}
          {tab === "Attendance" && <AdminAttendance />}
          {tab === "Personalities" && <AdminPersonalities />}
          {tab === "Twins" && <AdminTwins />}
        </div>
      </div>
    );
  }

  return (
    <div className="wrapped-root">
      {content}
      {preview && <WrappedPlayer scenes={preview} durationMs={7000} label="Preview" onExit={() => setPreview(null)} />}
    </div>
  );
};

export default WrappedAdmin;
