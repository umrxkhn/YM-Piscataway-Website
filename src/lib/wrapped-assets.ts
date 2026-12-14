import heroPhoto1 from "@/assets/hero-photo-1.jpg";
import heroPhoto2 from "@/assets/hero-photo-2.jpg";
import heroPhoto3 from "@/assets/hero-photo-3.jpg";
import heroPhoto4 from "@/assets/hero-photo-4.jpg";
import heroPhoto5 from "@/assets/hero-photo-5.jpg";
import heroPhoto6 from "@/assets/hero-photo-6.jpg";
import heroPhoto7 from "@/assets/hero-photo-7.jpg";
import heroPhoto8 from "@/assets/hero-photo-8.jpg";
import heroPhoto9 from "@/assets/hero-photo-9.jpg";
import heroPhoto10 from "@/assets/hero-photo-10.jpg";
import heroPhoto11 from "@/assets/hero-photo-11.jpg";
import heroPhoto12 from "@/assets/hero-photo-12.jpg";
import { supabase } from "@/integrations/supabase/client";
import type { ResolvedWrappedSlide, WrappedSlide } from "@/lib/wrapped";

export const wrappedPhotoMap: Record<string, string> = {
  "hero-photo-1": heroPhoto1,
  "hero-photo-2": heroPhoto2,
  "hero-photo-3": heroPhoto3,
  "hero-photo-4": heroPhoto4,
  "hero-photo-5": heroPhoto5,
  "hero-photo-6": heroPhoto6,
  "hero-photo-7": heroPhoto7,
  "hero-photo-8": heroPhoto8,
  "hero-photo-9": heroPhoto9,
  "hero-photo-10": heroPhoto10,
  "hero-photo-11": heroPhoto11,
  "hero-photo-12": heroPhoto12,
};

export const collagePhotos = [heroPhoto1, heroPhoto8, heroPhoto3, heroPhoto6];

export async function resolveWrappedSlides(slides: WrappedSlide[]): Promise<ResolvedWrappedSlide[]> {
  return Promise.all(slides.map(async (slide) => {
    if (slide.image_url) {
      if (/^https?:\/\//.test(slide.image_url)) return { ...slide, resolvedImageUrl: slide.image_url };
      const { data, error } = await supabase.functions.invoke("get-wrapped-photo-url", {
        body: { path: slide.image_url },
      });
      if (!error && data?.signedUrl) return { ...slide, resolvedImageUrl: data.signedUrl };
    }
    if (slide.image_key && wrappedPhotoMap[slide.image_key]) {
      return { ...slide, resolvedImageUrl: wrappedPhotoMap[slide.image_key] };
    }
    return { ...slide };
  }));
}
