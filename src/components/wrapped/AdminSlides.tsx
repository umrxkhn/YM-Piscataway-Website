import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { safeStorageFileName, type WrappedSlide } from "@/lib/wrapped";

const slideTypes = ["stat", "text", "photo", "collage", "closing"];
const accents = ["gold", "cyan", "coral", "lime", "violet"];
const photoTypes = ["image/jpeg", "image/png", "image/webp"];

async function uploadPhoto(file: File) {
  if (!photoTypes.includes(file.type)) throw new Error("Photos must be JPG, PNG or WebP");
  if (file.size > 10 * 1024 * 1024) throw new Error("Photos must be under 10 MB");
  const path = `slides/${crypto.randomUUID()}-${safeStorageFileName(file.name)}`;
  const { error } = await supabase.storage.from("wrapped-photos").upload(path, file, { contentType: file.type });
  if (error) throw error;
  return path;
}

function SlideEditor({ slide, isFirst, isLast, onMove, onChanged }: { slide: WrappedSlide; isFirst: boolean; isLast: boolean; onMove: (direction: -1 | 1) => void; onChanged: () => void }) {
  const [draft, setDraft] = useState(slide);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<WrappedSlide>) => setDraft((current) => ({ ...current, ...patch }));

  const save = async (patch: Partial<WrappedSlide> = {}) => {
    setBusy(true);
    const next = { ...draft, ...patch };
    const { error } = await supabase
      .from("wrapped_slides")
      .update({
        eyebrow: next.eyebrow,
        title: next.title,
        description: next.description,
        metric: next.metric,
        metric_prefix: next.metric_prefix,
        metric_suffix: next.metric_suffix,
        slide_type: next.slide_type,
        accent: next.accent,
        is_visible: next.is_visible,
        is_sample: next.is_sample,
        image_url: next.image_url,
        image_key: next.image_key,
      })
      .eq("id", slide.id);
    setBusy(false);
    if (error) {
      toast("Could not save this slide");
      return;
    }
    setDraft(next);
    toast("Slide saved");
    onChanged();
  };

  const remove = async () => {
    if (!window.confirm(`Delete the slide "${slide.title}"?`)) return;
    const { error } = await supabase.from("wrapped_slides").delete().eq("id", slide.id);
    if (error) toast("Could not delete this slide");
    else onChanged();
  };

  const replacePhoto = async (file?: File) => {
    if (!file) return;
    try {
      const path = await uploadPhoto(file);
      await save({ image_url: path, image_key: null });
    } catch (error) {
      toast((error as Error).message);
    }
  };

  return (
    <div className="wrapped-admin-panel p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs">Small label
          <input className="wrapped-admin-field mt-1" value={draft.eyebrow} onChange={(event) => set({ eyebrow: event.target.value })} />
        </label>
        <label className="text-xs">Title
          <input className="wrapped-admin-field mt-1" value={draft.title} onChange={(event) => set({ title: event.target.value })} />
        </label>
        <label className="text-xs sm:col-span-2">Description
          <textarea className="wrapped-admin-field mt-1" rows={2} value={draft.description} onChange={(event) => set({ description: event.target.value })} />
        </label>
        <div className="grid grid-cols-3 gap-3">
          <label className="text-xs">Before
            <input className="wrapped-admin-field mt-1" value={draft.metric_prefix} onChange={(event) => set({ metric_prefix: event.target.value })} />
          </label>
          <label className="text-xs">Number
            <input
              className="wrapped-admin-field mt-1"
              type="number"
              value={draft.metric ?? ""}
              onChange={(event) => set({ metric: event.target.value === "" ? null : Number(event.target.value) })}
            />
          </label>
          <label className="text-xs">After
            <input className="wrapped-admin-field mt-1" value={draft.metric_suffix} onChange={(event) => set({ metric_suffix: event.target.value })} />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-xs">Layout
            <select className="wrapped-admin-field mt-1" value={draft.slide_type} onChange={(event) => set({ slide_type: event.target.value })}>
              {slideTypes.map((type) => <option key={type}>{type}</option>)}
            </select>
          </label>
          <label className="text-xs">Color
            <select className="wrapped-admin-field mt-1" value={draft.accent} onChange={(event) => set({ accent: event.target.value })}>
              {accents.map((accent) => <option key={accent}>{accent}</option>)}
            </select>
          </label>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-4 text-xs">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={draft.is_visible} onChange={(event) => set({ is_visible: event.target.checked })} /> Show in slideshow
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={draft.is_sample} onChange={(event) => set({ is_sample: event.target.checked })} /> Label as sample data
        </label>
        <label className="cursor-pointer underline underline-offset-4">
          {draft.image_url || draft.image_key ? "Replace photo" : "Add photo"}
          <input type="file" accept={photoTypes.join(",")} className="hidden" onChange={(event) => replacePhoto(event.target.files?.[0])} />
        </label>
        <div className="ml-auto flex items-center gap-2">
          <button type="button" className="wrapped-icon-button" aria-label="Move up" disabled={isFirst} onClick={() => onMove(-1)}><ArrowUp size={16} /></button>
          <button type="button" className="wrapped-icon-button" aria-label="Move down" disabled={isLast} onClick={() => onMove(1)}><ArrowDown size={16} /></button>
          <button type="button" className="wrapped-icon-button" aria-label="Delete slide" onClick={remove}><Trash2 size={16} /></button>
          <button type="button" className="wrapped-button !min-h-0 !py-2" disabled={busy} onClick={() => save()}>Save</button>
        </div>
      </div>
    </div>
  );
}

export function AdminSlides() {
  const queryClient = useQueryClient();
  const { data: slides = [], isLoading, isError } = useQuery({
    queryKey: ["wrapped-admin-slides"],
    queryFn: async () => {
      const { data, error } = await supabase.from("wrapped_slides").select("*").order("sort_order").order("id");
      if (error) throw error;
      return data;
    },
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["wrapped-admin-slides"] });
    queryClient.invalidateQueries({ queryKey: ["wrapped-public"] });
  };
  const nextOrder = () => (slides.length ? Math.max(...slides.map((slide) => slide.sort_order)) + 10 : 10);

  const move = async (position: number, direction: -1 | 1) => {
    const current = slides[position];
    const other = slides[position + direction];
    if (!current || !other) return;
    const results = await Promise.all([
      supabase.from("wrapped_slides").update({ sort_order: other.sort_order }).eq("id", current.id),
      supabase.from("wrapped_slides").update({ sort_order: current.sort_order }).eq("id", other.id),
    ]);
    if (results.some((result) => result.error)) toast("Could not reorder the slides");
    refresh();
  };

  const addSlide = async () => {
    const { error } = await supabase.from("wrapped_slides").insert({ title: "New slide", eyebrow: "YM Piscataway", slide_type: "text", is_sample: false, sort_order: nextOrder() });
    if (error) toast("Could not add a slide");
    refresh();
  };

  const addPhotos = async (files: FileList | null) => {
    if (!files?.length) return;
    let order = nextOrder();
    for (const file of Array.from(files)) {
      try {
        const path = await uploadPhoto(file);
        const { error } = await supabase.from("wrapped_slides").insert({ title: "Event photo", eyebrow: "Memory", slide_type: "photo", image_url: path, is_sample: false, sort_order: order });
        if (error) throw error;
        order += 10;
      } catch (error) {
        toast(`${file.name}: ${(error as Error).message}`);
      }
    }
    toast("Photos uploaded as new slides");
    refresh();
  };

  if (isLoading) return <p>Loading slides...</p>;
  if (isError) return <p>Could not load the slides, please refresh</p>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <button type="button" className="wrapped-button !min-h-0 !py-2" onClick={addSlide}>Add slide</button>
        <label className="wrapped-button wrapped-button--ghost !min-h-0 cursor-pointer !py-2">
          Upload event photos
          <input type="file" multiple accept={photoTypes.join(",")} className="hidden" onChange={(event) => addPhotos(event.target.files)} />
        </label>
      </div>
      {slides.map((slide, position) => (
        <SlideEditor
          key={`${slide.id}-${slide.updated_at}`}
          slide={slide}
          isFirst={position === 0}
          isLast={position === slides.length - 1}
          onMove={(direction) => move(position, direction)}
          onChanged={refresh}
        />
      ))}
    </div>
  );
}
