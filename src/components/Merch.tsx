import { Shirt } from "lucide-react";

const Merch = () => {
  return (
    <section id="merch" className="bg-background py-12">
      <div className="container mx-auto px-4">
        <div className="interactive-card relative mx-auto grid max-w-4xl overflow-hidden rounded-2xl border border-primary/50 bg-gradient-to-br from-primary/10 via-background to-background px-6 py-9 text-center sm:px-10 md:grid-cols-[1.2fr_1fr] md:items-center md:py-12 md:text-left">
          <div className="relative z-10">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-primary">
              Young Muslims Piscataway
            </p>
            <h2 className="mt-3 font-heading text-4xl font-normal text-gold-gradient sm:text-5xl">
              Our Merch
            </h2>
            <p className="mt-3 font-heading text-xl text-foreground sm:text-2xl">
              Rep your community
            </p>
            <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground md:mx-0">
              From Friday nights to everyday life, a new way to carry the brotherhood with you
            </p>
            <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-primary/50 bg-primary/10 px-5 py-2 text-sm font-medium text-primary">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-primary" />
              Coming soon
            </p>
          </div>
          <div aria-hidden="true" className="relative mx-auto mt-8 flex h-48 w-48 items-center justify-center md:mt-0 md:h-60 md:w-60">
            <div className="absolute inset-5 rounded-full bg-primary/10 blur-2xl" />
            <div className="absolute inset-0 rounded-full border border-primary/15" />
            <div className="absolute inset-5 rounded-full border border-primary/30" />
            <div className="relative flex h-32 w-32 flex-col items-center justify-center rounded-full border border-primary/50 bg-card md:h-40 md:w-40">
              <Shirt className="h-14 w-14 text-primary md:h-16 md:w-16" strokeWidth={1.2} />
              <span className="mt-3 text-[10px] font-medium tracking-[0.3em] text-primary">YM PISCATAWAY</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Merch;