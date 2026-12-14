const Merch = () => {
  return (
    <section id="merch" className="bg-muted/30 py-12">
      <div className="container mx-auto px-4">
        <div className="interactive-card relative mx-auto max-w-2xl overflow-hidden rounded-xl border border-primary/50 bg-transparent px-6 py-10 text-center sm:px-10">
          <div aria-hidden="true" className="absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-primary to-transparent" />
          <div>
            <p className="mb-4 text-[10px] font-medium uppercase tracking-[0.25em] text-muted-foreground sm:text-xs">
              Young Muslims Piscataway
            </p>
            <h2 className="font-heading text-3xl font-normal text-gold-gradient sm:text-4xl">
              Our Merch
            </h2>
            <div aria-hidden="true" className="mx-auto my-5 flex max-w-36 items-center gap-3">
              <span className="h-px flex-1 bg-primary/25" />
              <span className="h-1.5 w-1.5 rotate-45 bg-primary/70" />
              <span className="h-px flex-1 bg-primary/25" />
            </div>
            <p className="mx-auto max-w-md text-sm leading-relaxed text-muted-foreground">
              From Friday nights to everyday life, a new way to carry the brotherhood with you
            </p>
            <p className="interactive-card mt-6 inline-flex items-center gap-2.5 rounded-full border border-primary/50 bg-primary/10 px-5 py-2 text-sm font-medium text-primary hover:bg-primary/20 motion-reduce:transform-none motion-reduce:transition-none">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-primary" />
              Coming Soon
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Merch;