import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Play, Share2 } from "lucide-react";
import { toast } from "sonner";
import ymLogo from "@/assets/ym-logo.png";
import WrappedPlayer from "@/components/wrapped/WrappedPlayer";
import { sendWrappedVerification, useWrappedUser } from "@/hooks/use-wrapped-user";
import { supabase } from "@/integrations/supabase/client";
import { resolveWrappedSlides } from "@/lib/wrapped-assets";
import { personalToScenes, slidesToScenes } from "@/lib/wrapped-scenes";
import { sharePersonalStory } from "@/lib/wrapped-story";
import { defaultWrappedSettings, fallbackWrappedSlides, type PersonalWrapped } from "@/lib/wrapped";
import "@/wrapped.css";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const Wrapped = () => {
  const queryClient = useQueryClient();
  const { user } = useWrappedUser();
  const [mode, setMode] = useState<"landing" | "chapter" | "personal">("landing");
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState("");

  const wrapped = useQuery({
    queryKey: ["wrapped-public"],
    queryFn: async () => {
      const [settings, slides] = await Promise.all([
        supabase.from("wrapped_settings").select("*").eq("id", "piscataway-2026").maybeSingle(),
        supabase.from("wrapped_slides").select("*").eq("is_visible", true).order("sort_order").order("id"),
      ]);
      if (settings.error || slides.error || !settings.data) {
        return { settings: defaultWrappedSettings, slides: await resolveWrappedSlides(fallbackWrappedSlides) };
      }
      return { settings: settings.data, slides: await resolveWrappedSlides(slides.data ?? []) };
    },
  });

  const personal = useQuery({
    queryKey: ["wrapped-personal", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_personal_wrapped");
      if (error) throw error;
      return data as unknown as PersonalWrapped;
    },
  });

  const settings = wrapped.data?.settings ?? defaultWrappedSettings;
  const chapterScenes = useMemo(() => slidesToScenes(wrapped.data?.slides ?? []), [wrapped.data]);
  const canPlay = settings.published && chapterScenes.length > 0;

  const story = async (action: "share" | "download") => {
    if (!personal.data) return;
    try {
      const result = await sharePersonalStory(personal.data, action);
      if (result === "downloaded") toast("Your Story image was saved");
    } catch (error) {
      if ((error as Error).name !== "AbortError") toast("Could not create your Story image, please try again");
    }
  };

  const personalScenes = useMemo(() => {
    if (!personal.data?.found) return [];
    const scenes = personalToScenes(personal.data);
    scenes[scenes.length - 1].footer = (
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" className="wrapped-button" onClick={() => story("share")}>
          <Share2 size={18} /> Share to Story
        </button>
        <button type="button" className="wrapped-button wrapped-button--ghost" onClick={() => story("download")}>
          <Download size={18} /> Download image
        </button>
      </div>
    );
    return scenes;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [personal.data]);

  const unlock = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = email.trim().toLowerCase();
    if (!emailPattern.test(trimmed)) {
      toast("Please enter a valid email");
      return;
    }
    setSending(true);
    const { error } = await sendWrappedVerification(trimmed, "/wrapped");
    setSending(false);
    if (error) {
      toast("We could not send your verification email, please try again in a minute");
      return;
    }
    setSentTo(trimmed);
  };

  const setMatching = async (optIn: boolean) => {
    const { error } = await supabase.rpc("set_wrapped_matching", { _opt_in: optIn });
    if (error) {
      toast("Could not update your matching choice");
      return;
    }
    queryClient.invalidateQueries({ queryKey: ["wrapped-personal"] });
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setSentTo("");
    setEmail("");
  };

  const titleWords = settings.title.split(" ");

  return (
    <div className="wrapped-root">
      <main className="wrapped-landing flex items-center justify-center px-5 py-12">
        <div className="wrapped-orbit -left-[22vw] -top-[26vw]" aria-hidden="true" />
        <div className="wrapped-orbit -bottom-[30vw] -right-[24vw]" style={{ animationDirection: "reverse" }} aria-hidden="true" />

        <div className="wrapped-enter relative z-10 flex w-full max-w-xl flex-col items-center text-center">
          <img src={ymLogo} alt="YM Piscataway" className="h-20 w-20 rounded-full object-cover" width={80} height={80} />
          <p className="mt-5 text-xs font-bold uppercase tracking-[0.32em] text-[hsl(var(--wrapped-muted))]">
            Young Muslims · Piscataway
          </p>
          <h1 className="wrapped-display mt-5 text-[clamp(4.5rem,19vw,9.5rem)]">
            {titleWords.map((word) => (
              <span key={word} className={`block ${/^\d{4}$/.test(word) ? "wrapped-accent-gold" : ""}`}>
                {word}
              </span>
            ))}
          </h1>
          <p className="mt-6 max-w-md text-base sm:text-lg text-[hsl(var(--wrapped-foreground)/0.78)]">{settings.subtitle}</p>

          <div className="mt-8 flex flex-col items-center gap-3">
            <button type="button" className="wrapped-button" disabled={!canPlay} onClick={() => setMode("chapter")}>
              <Play size={18} fill="currentColor" /> Play Piscataway Wrapped
            </button>
            {!wrapped.isLoading && !settings.published && (
              <p className="text-sm text-[hsl(var(--wrapped-muted))]">Piscataway Wrapped is coming soon</p>
            )}
            {settings.published && settings.sample_data && (
              <p className="rounded-full border border-[hsl(var(--wrapped-gold)/0.4)] px-3 py-1 text-xs font-semibold text-[hsl(var(--wrapped-gold))]">
                Showing sample data until real statistics are uploaded
              </p>
            )}
          </div>

          <section className="mt-9 w-full rounded-3xl border border-[hsl(var(--wrapped-foreground)/0.14)] bg-[hsl(var(--wrapped-foreground)/0.04)] p-5 text-left sm:p-6">
            <h2 className="text-xs font-bold uppercase tracking-[0.24em]">Unlock Your Personal Wrapped</h2>

            {!user && !sentTo && (
              <>
                <form onSubmit={unlock} className="mt-4 flex flex-col gap-3 sm:flex-row">
                  <input
                    type="email"
                    aria-label="Email address"
                    placeholder="you@email.com"
                    className="wrapped-input"
                    value={email}
                    maxLength={255}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                  <button type="submit" className="wrapped-button shrink-0" disabled={sending || !settings.published}>
                    {sending ? "Sending..." : "Unlock"}
                  </button>
                </form>
                <p className="mt-4 text-xs leading-relaxed text-[hsl(var(--wrapped-muted))]">
                  Use the email you registered with YM Piscataway. We will send a verification link so only you can see your stats
                </p>
              </>
            )}

            {!user && sentTo && (
              <div className="mt-4 text-sm leading-relaxed">
                <p>Check your inbox at <strong>{sentTo}</strong> and open the verification link to unlock your Wrapped</p>
                <button type="button" className="mt-3 text-[hsl(var(--wrapped-gold))] underline underline-offset-4" onClick={() => setSentTo("")}>
                  Use a different email
                </button>
              </div>
            )}

            {user && (
              <div className="mt-4 text-sm leading-relaxed">
                {personal.isLoading && <p>Loading your Wrapped...</p>}
                {personal.isError && <p>We could not load your Wrapped, please refresh and try again</p>}
                {personal.data && !personal.data.found && (
                  <p>We could not find attendance for {user.email} yet. Check with your coordinator that this is your registered email</p>
                )}
                {personal.data?.found && (
                  <>
                    <p className="text-base">Assalamu alaikum, <strong>{personal.data.display_name}</strong>. Your Wrapped is ready</p>
                    <button type="button" className="wrapped-button mt-4" onClick={() => setMode("personal")}>
                      <Play size={18} fill="currentColor" /> Play My Wrapped
                    </button>
                    <label className="mt-4 flex cursor-pointer items-start gap-3 text-xs text-[hsl(var(--wrapped-muted))]">
                      <input
                        type="checkbox"
                        className="mt-0.5 h-4 w-4 accent-[hsl(var(--wrapped-gold))]"
                        checked={Boolean(personal.data.opted_into_matching)}
                        onChange={(event) => setMatching(event.target.checked)}
                      />
                      <span>Include me in Brotherhood Twin matching. Your name is only shown to your twin, and only if they opted in too</span>
                    </label>
                  </>
                )}
                <button type="button" className="mt-4 block text-xs text-[hsl(var(--wrapped-muted))] underline underline-offset-4" onClick={signOut}>
                  Sign out of {user.email}
                </button>
              </div>
            )}
          </section>

          <p className="mt-6 text-xs text-[hsl(var(--wrapped-muted))]">{settings.year} Year in Review</p>
        </div>
      </main>

      {mode === "chapter" && canPlay && (
        <WrappedPlayer scenes={chapterScenes} durationMs={settings.story_duration_ms} label={settings.title} onExit={() => setMode("landing")} />
      )}
      {mode === "personal" && personalScenes.length > 0 && (
        <WrappedPlayer scenes={personalScenes} durationMs={settings.story_duration_ms} label={`My Wrapped ${settings.year}`} onExit={() => setMode("landing")} />
      )}
    </div>
  );
};

export default Wrapped;
