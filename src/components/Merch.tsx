const Merch = () => {
  return (
    <section id="merch" className="bg-background py-12">
      <div className="container mx-auto px-4">
        <div className="interactive-card mx-auto max-w-2xl rounded-xl border border-primary/50 bg-transparent px-6 py-8 text-center sm:px-10">
          <div>
            <h2 className="font-heading text-3xl font-normal text-gold-gradient sm:text-4xl">
              Our Merch
            </h2>
            <p className="mt-3 font-heading text-xl text-foreground sm:text-2xl">
              Rep your community
            </p>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
              From Friday nights to everyday life, a new way to carry the brotherhood with you
            </p>
            <p className="mt-5 text-sm font-medium text-primary">
              Coming Soon
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Merch;