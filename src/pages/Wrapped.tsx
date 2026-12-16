import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ArrowLeft, Play } from "lucide-react";
import heroCollage from "@/assets/hero-collage.jpg";
import heroCollageMobile from "@/assets/hero-collage-mobile.png";
import WrappedPlayer from "@/components/wrapped/WrappedPlayer";
import { supabase } from "@/integrations/supabase/client";
import { resolveWrappedSlides } from "@/lib/wrapped-assets";
import { personalToScenes, slidesToScenes } from "@/lib/wrapped-scenes";
import { defaultWrappedSettings, fallbackWrappedSlides, type PersonalWrapped } from "@/lib/wrapped";
import "@/wrapped.css";

const Wrapped = () => {
  const [mode, setMode] = useState<"landing" | "chapter" | "personal">("landing");
  const [nameInput, setNameInput] = useState("");
  const [emptyNameError, setEmptyNameError] = useState(false);
  const [name, setName] = useState("");
  const openWhenReady = useRef(false);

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
    queryKey: ["wrapped-personal", name],
    enabled: Boolean(name),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_personal_wrapped_by_name", { _name: name });
      if (error) throw error;
      return data as unknown as PersonalWrapped;
    },
  });

  // Unlock opens the personal Wrapped straight away, once the brother's numbers have loaded
  useEffect(() => {
    if (!openWhenReady.current || !personal.data) return;
    openWhenReady.current = false;
    if (personal.data.found) setMode("personal");
  }, [personal.data]);

  const settings = wrapped.data?.settings ?? defaultWrappedSettings;
  const chapterScenes = useMemo(() => slidesToScenes(wrapped.data?.slides ?? []), [wrapped.data]);
  const canPlay = settings.published && chapterScenes.length > 0;

  const personalScenes = useMemo(() => {
    if (!personal.data?.found) return [];
    return personalToScenes(personal.data);
  }, [personal.data]);

  const unlock = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = nameInput.trim().replace(/\s+/g, " ");
    if (trimmed.length < 1) {
      setEmptyNameError(true);
      return;
    }
    setEmptyNameError(false);
    openWhenReady.current = true;
    setName(trimmed);
  };

  // Leaving a personal Wrapped clears the name, so the next brother starts from an empty field
  const closePersonal = () => {
    setMode("landing");
    setName("");
    setNameInput("");
    setEmptyNameError(false);
  };

  return (
    <div className="wrapped-root">
      <main className="wrapped-landing standalone-landing">
        <img src={heroCollageMobile} alt="" className="standalone-background md:hidden" />
        <img src={heroCollage} alt="" className="standalone-background hidden md:block" width={1920} height={1080} />
        <div className="fixed inset-0 bg-background/75" />

        <div className="wrapped-enter wrapped-landing-content relative z-10 flex w-full max-w-4xl flex-col items-center text-center">
          <Link to="/" className="inline-flex items-center gap-2 text-sm text-foreground/80 transition-colors hover:text-primary">
            <ArrowLeft size={16} aria-hidden="true" /> Back To Home
          </Link>
          <h1 className="wrapped-landing-title font-heading font-normal uppercase text-gold-gradient">
            <span className="wrapped-landing-title-main block tracking-tight">YOUNG MUSLIMS</span>
            <span className="wrapped-landing-title-chapter block tracking-wide">PISCATAWAY</span>
            <span className="wrapped-landing-title-event block tracking-wide">WRAPPED {settings.year}</span>
          </h1>

          <div className="wrapped-chapter-entry w-full max-w-xl">
            <button type="button" className="wrapped-button wrapped-button--chapter" disabled={!canPlay} onClick={() => setMode("chapter")}>
              <span className="wrapped-chapter-play" aria-hidden="true"><Play size={22} fill="currentColor" /></span>
              <span className="wrapped-chapter-copy">
                <span className="wrapped-chapter-kicker">Our year together</span>
                <span className="wrapped-chapter-label">Play Piscataway Wrapped</span>
              </span>
            </button>
            {!wrapped.isLoading && !settings.published && (
              <p className="text-sm text-[hsl(var(--wrapped-muted))]">Piscataway Wrapped is coming soon</p>
            )}
          </div>

          <section className="wrapped-unlock-card w-full max-w-xl rounded-xl border border-[hsl(var(--wrapped-gold)/0.5)] p-5 text-center sm:p-6">
            <h2 className="text-xs font-bold uppercase tracking-[0.24em]">Unlock Your Personal Wrapped</h2>

            <form onSubmit={unlock} className="mt-4 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <input
                type="text"
                aria-label="Your Full Name"
                aria-invalid={emptyNameError}
                aria-describedby={emptyNameError ? "wrapped-empty-name-error" : undefined}
                placeholder="Your Full Name"
                autoComplete="name"
                className="wrapped-input cursor-text text-center"
                value={nameInput}
                maxLength={120}
                onChange={(event) => {
                  setNameInput(event.target.value);
                  setEmptyNameError(false);
                }}
              />
              <button type="submit" className="wrapped-button wrapped-button--ghost shrink-0" disabled={!settings.published || personal.isFetching}>
                Unlock
              </button>
            </form>

            <div className="mt-4 text-xs leading-relaxed text-[hsl(var(--wrapped-muted))]" aria-live="polite">
              {emptyNameError && <p id="wrapped-empty-name-error" className="text-sm text-[hsl(var(--wrapped-foreground))]">Please enter your name</p>}
              {!emptyNameError && name && personal.isFetching && <p>Loading your Wrapped...</p>}
              {!emptyNameError && name && !personal.isFetching && personal.isError && <p>We could not load your Wrapped, please try again</p>}
              {!emptyNameError && name && !personal.isFetching && personal.data && !personal.data.found && (
                <p className="text-sm text-[hsl(var(--wrapped-foreground))]" data-testid="wrapped-name-error">
                  {personal.data.ambiguous
                    ? "More than one brother has this name, please ask your coordinator for help"
                    : "We couldn't find your name. Try your nickname, your full first and last name, or check the spelling"}
                </p>
              )}
              {!emptyNameError && !name && <p>Enter your first and last name or nickname the way your recognized at YM</p>}
            </div>
          </section>

        </div>
      </main>

      {mode === "chapter" && canPlay && (
        <WrappedPlayer scenes={chapterScenes} durationMs={settings.story_duration_ms} label={settings.title} onExit={() => setMode("landing")} />
      )}
      {mode === "personal" && personalScenes.length > 0 && (
        <WrappedPlayer scenes={personalScenes} durationMs={settings.story_duration_ms} label={`My Wrapped ${settings.year}`} onExit={closePersonal} />
      )}
    </div>
  );
};

export default Wrapped;
