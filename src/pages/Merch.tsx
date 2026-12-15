import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Instagram } from "lucide-react";
import heroCollage from "@/assets/hero-collage.jpg";
import heroCollageMobile from "@/assets/hero-collage-mobile.png";
import ymLogo from "@/assets/ym-logo.png";

const Merch = () => {
  useEffect(() => {
    const previous = document.title;
    document.title = "Merch | Young Muslims Piscataway";
    return () => {
      document.title = previous;
    };
  }, []);

  return (
    <div className="flex min-h-[100svh] flex-col bg-background">
      <nav className="fixed left-0 right-0 top-0 z-50 border-b border-border bg-background">
        <div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-6">
          <Link to="/" className="flex items-center gap-3 transition-all duration-200 hover:scale-105">
            <img src={ymLogo} alt="" className="h-10 w-10 rounded-full object-cover" />
            <span className="font-heading text-xl font-bold tracking-wider text-primary">YM Piscataway</span>
          </Link>
          <Link to="/" className="flex items-center gap-2 text-sm font-medium text-foreground/70 transition-colors hover:text-primary">
            <ArrowLeft size={16} aria-hidden="true" />
            Home
          </Link>
        </div>
      </nav>

      <main className="relative flex flex-1 items-center justify-center overflow-hidden px-4 pb-16 pt-28">
        <img src={heroCollageMobile} alt="" className="absolute inset-0 h-full w-full object-cover object-center md:hidden" />
        <img src={heroCollage} alt="" className="absolute inset-0 hidden h-full w-full object-cover object-center md:block" width={1920} height={1080} />
        <div className="absolute inset-0 bg-background/80" />
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,hsl(var(--primary)/0.14),transparent_60%)]" />

        <div className="relative z-10 mx-auto max-w-3xl text-center">
          <p className="font-heading text-sm tracking-[0.3em] text-primary sm:text-base">YOUNG MUSLIMS PISCATAWAY</p>
          <h1 className="mt-4 font-heading text-6xl font-normal leading-tight tracking-tight text-gold-gradient sm:text-8xl">OUR MERCH</h1>
          <div aria-hidden="true" className="mx-auto my-6 flex max-w-48 items-center gap-3">
            <span className="h-px flex-1 bg-primary/40" />
            <span className="h-2 w-2 rotate-45 bg-primary" />
            <span className="h-px flex-1 bg-primary/40" />
          </div>
          <p className="font-script text-2xl font-light text-foreground/80 sm:text-3xl">
            From Friday nights to everyday life, a new way to carry the brotherhood with you
          </p>

          <p className="interactive-card mt-10 inline-flex items-center gap-3 rounded-full border border-primary/60 bg-primary/10 px-8 py-3 font-heading text-xl tracking-[0.2em] text-primary hover:bg-primary/20 motion-reduce:transform-none motion-reduce:transition-none sm:text-2xl">
            <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60 motion-reduce:animate-none" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-primary" />
            </span>
            COMING SOON
          </p>

          <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
            <a
              href="https://www.instagram.com/ym.piscataway.brothers/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-md bg-gold-gradient px-8 py-3 font-semibold text-primary-foreground transition-all duration-200 hover:scale-105 hover:shadow-[0_0_20px_2px_hsl(var(--primary)/0.4)]"
            >
              <Instagram size={18} aria-hidden="true" />
              Follow For The Drop
            </a>
            <Link
              to="/"
              className="rounded-md border border-primary px-8 py-3 font-semibold text-primary transition-all duration-200 hover:scale-105 hover:bg-primary/10 hover:shadow-[0_0_20px_2px_hsl(var(--primary)/0.4)]"
            >
              Back To Home
            </Link>
          </div>
        </div>
      </main>

      <footer className="border-t border-border bg-background py-8 text-center">
        <Link to="/" className="font-heading text-lg font-bold text-gold-gradient transition-opacity hover:opacity-80">
          Young Muslims Piscataway
        </Link>
        <p className="mt-2 text-sm text-muted-foreground">For the youth – By the youth · Est. 2001</p>
      </footer>
    </div>
  );
};

export default Merch;
