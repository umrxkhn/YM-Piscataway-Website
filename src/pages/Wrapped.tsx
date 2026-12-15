import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, Play, Share2 } from "lucide-react";
import { toast } from "sonner";
import heroCollage from "@/assets/hero-collage.jpg";
import heroCollageMobile from "@/assets/hero-collage-mobile.png";
import WrappedPlayer from "@/components/wrapped/WrappedPlayer";
import { supabase } from "@/integrations/supabase/client";
import { resolveWrappedSlides } from "@/lib/wrapped-assets";
import { personalToScenes, slidesToScenes } from "@/lib/wrapped-scenes";
import { sharePersonalStory } from "@/lib/wrapped-story";
import { defaultWrappedSettings, fallbackWrappedSlides, type PersonalWrapped } from "@/lib/wrapped";
import "@/wrapped.css";

const Wrapped = () => {
  const [mode, setMode] = useState<"landing" | "chapter" | "personal">("landing");
  const [nameInput, setNameInput] = useState("");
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

  const unlock = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = nameInput.trim().replace(/\s+/g, " ");
    if (trimmed.length < 1) {
      toast("Please enter your full name");
      return;
    }
    openWhenReady.current = true;
    setName(trimmed);
  };

  const reset = () => {
    setName("");
    setNameInput("");
  };

  return (
    <div className="wrapped-root">
      <main className="wrapped-landing flex items-center justify-center px-5 py-12">
        <img src={heroCollageMobile} alt="" className="absolute inset-0 h-full w-full object-cover object-center md:hidden" />
        <img src={heroCollage} alt="" className="absolute inset-0 hidden h-full w-full object-cover object-center md:block" width={1920} height={1080} />
        <div className="absolute inset-0 bg-background/75" />

        <div className="wrapped-enter relative z-10 flex w-full max-w-4xl flex-col items-center text-center">
          <h1 className="font-heading font-normal uppercase text-gold-gradient">
            <span className="block text-5xl leading-tight tracking-tight sm:text-7xl md:text-8xl">YOUNG MUSLIMS</span>
            <span className="mt-1 block text-3xl tracking-wide sm:text-5xl md:text-6xl">PISCATAWAY</span>
            <span className="mt-2 block text-2xl tracking-wide sm:text-3xl md:text-4xl">WRAPPED</span>
          </h1>
          <p className="font-script mt-4 max-w-2xl text-2xl font-light text-foreground/80 sm:text-3xl md:text-4xl">{settings.subtitle}</p>
          <p className="font-heading mt-4 text-base font-normal tracking-[0.3em] text-primary sm:text-lg md:text-xl">{settings.year}</p>

          <div className="mt-6 flex flex-col items-center gap-3">
            <button type="button" className="wrapped-button" disabled={!canPlay} onClick={() => setMode("chapter")}>
              <Play size={18} fill="currentColor" /> Play Piscataway Wrapped
            </button>
            {!wrapped.isLoading && !settings.published && (
              <p className="text-sm text-[hsl(var(--wrapped-muted))]">Piscataway Wrapped is coming soon</p>
            )}
          </div>

          <section className="wrapped-unlock-card mt-9 w-full max-w-xl rounded-xl border border-[hsl(var(--wrapped-gold)/0.5)] bg-transparent p-5 text-center sm:p-6">
            <h2 className="text-xs font-bold uppercase tracking-[0.24em]">Unlock Your Personal Wrapped</h2>

            {!name && (
              <>
                <form onSubmit={unlock} className="mt-4 flex flex-col items-center justify-center gap-3 sm:flex-row">
                  <input
                    type="text"
                    aria-label="Your Full Name"
                    placeholder="Your Full Name"
                    autoComplete="name"
                    className="wrapped-input cursor-text text-center"
                    value={nameInput}
                    maxLength={120}
                    onChange={(event) => setNameInput(event.target.value)}
                  />
                  <button type="submit" className="wrapped-button shrink-0" disabled={!settings.published}>
                    Unlock
                  </button>
                </form>
                <p className="mt-4 text-xs leading-relaxed text-[hsl(var(--wrapped-muted))]">
                  Enter your first and last name the way your recognized at YM
                </p>
              </>
            )}

            {name && (
              <div className="mt-4 text-sm leading-relaxed">
                {personal.isLoading && <p>Loading your Wrapped...</p>}
                {personal.isError && <p>We could not load your Wrapped, please try again</p>}
                {personal.data && !personal.data.found && (
                  <p>
                    {personal.data.ambiguous
                      ? "More than one brother has this name, please ask your coordinator for help"
                      : `We could not find attendance for ${name} yet. Check the spelling or ask your coordinator`}
                  </p>
                )}
                {personal.data?.found && (
                  <>
                    <p className="text-base">Assalamu alaikum, <strong>{personal.data.display_name}</strong>. Your Wrapped is ready</p>
                    <button type="button" className="wrapped-button mt-4" onClick={() => setMode("personal")}>
                      <Play size={18} fill="currentColor" /> Play My Wrapped
                    </button>
                  </>
                )}
                <button type="button" className="mx-auto mt-4 block text-xs text-[hsl(var(--wrapped-muted))] underline underline-offset-4" onClick={reset}>
                  Try a different name
                </button>
              </div>
            )}
          </section>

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
