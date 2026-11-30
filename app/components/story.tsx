import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { photo, type PhotoKey } from "../data/photos";

// Editorial building blocks for the brand story pages.

export function StoryHero({
  image,
  eyebrow,
  title,
  intro,
}: {
  image: PhotoKey;
  eyebrow?: string;
  title: string;
  intro: string;
}) {
  const p = photo(image);
  return (
    <section className="relative flex h-[560px] w-full items-end overflow-hidden md:h-[680px]">
      <Image src={p.src} alt={p.alt} fill preload sizes="100vw" className="object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
      <div className="gutter relative w-full pb-12 md:pb-16">
        <div className="page-x flex flex-col gap-4 text-white">
          {eyebrow && (
            <p className="text-sm font-medium tracking-[0.12em] uppercase">{eyebrow}</p>
          )}
          <h2 className="max-w-[760px] text-[40px] leading-[1.05] tracking-[-0.03em] md:text-[64px]">
            {title}
          </h2>
          <p className="max-w-[560px] text-base leading-[1.6] text-white/85 md:text-lg">
            {intro}
          </p>
          <p className="text-xs text-white/60">{p.place}</p>
        </div>
      </div>
    </section>
  );
}

export function TextWithImage({
  image,
  title,
  children,
  reverse = false,
  eyebrow,
}: {
  image: PhotoKey;
  title: string;
  children: ReactNode;
  reverse?: boolean;
  eyebrow?: string;
}) {
  const p = photo(image);
  return (
    <section className="gutter w-full py-12 md:py-20">
      <div className="page-x grid items-center gap-8 md:grid-cols-2 md:gap-16">
        <figure className={`flex flex-col gap-2 ${reverse ? "md:order-2" : ""}`}>
          <div className="relative aspect-[4/5] overflow-hidden rounded-[10px]">
            <Image
              src={p.src}
              alt={p.alt}
              fill
              sizes="(min-width: 810px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
          <figcaption className="text-xs text-muted">{p.place}</figcaption>
        </figure>
        <div className="flex flex-col gap-5 text-base leading-[1.7] text-black/75">
          {eyebrow && (
            <p className="text-sm font-medium tracking-[0.12em] text-black uppercase">{eyebrow}</p>
          )}
          <h2 className="text-[32px] leading-[1.15] tracking-[-0.02em] text-black md:text-[40px]">
            {title}
          </h2>
          {children}
        </div>
      </div>
    </section>
  );
}

/** A row of captioned photos, scrollable sideways on small screens. */
export function PhotoStrip({ images, title, intro }: { images: PhotoKey[]; title?: string; intro?: string }) {
  return (
    <section className="flex w-full flex-col gap-8 py-12 md:py-20">
      {(title || intro) && (
        <div className="gutter w-full">
          <div className="page-x flex flex-col gap-3">
            {title && (
              <h2 className="text-[32px] leading-[1.15] tracking-[-0.02em] md:text-[40px]">{title}</h2>
            )}
            {intro && <p className="max-w-[640px] text-base leading-[1.7] text-black/75">{intro}</p>}
          </div>
        </div>
      )}
      <div className="gutter w-full">
        <ul className="page-x flex snap-x gap-2 overflow-x-auto pb-2 md:grid md:grid-cols-5 md:overflow-visible">
          {images.map((key) => {
            const p = photo(key);
            return (
              <li key={key} className="w-[72vw] shrink-0 snap-start md:w-auto">
                <figure className="group flex flex-col gap-2">
                  <div className="relative aspect-[3/4] overflow-hidden rounded-[10px]">
                    <Image
                      src={p.src}
                      alt={p.alt}
                      fill
                      sizes="(min-width: 810px) 20vw, 72vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                  <figcaption className="text-xs text-muted">{p.place}</figcaption>
                </figure>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/** Full-width photo with a short statement over it. */
export function PhotoStatement({
  image,
  children,
  links,
}: {
  image: PhotoKey;
  children: ReactNode;
  links?: { label: string; href: string }[];
}) {
  const p = photo(image);
  return (
    <section className="relative flex min-h-[460px] w-full items-center overflow-hidden md:min-h-[560px]">
      <Image src={p.src} alt={p.alt} fill sizes="100vw" className="object-cover" />
      <div className="absolute inset-0 bg-black/45" />
      <div className="gutter relative w-full py-16">
        <div className="page-x flex flex-col items-center gap-8 text-center text-white">
          <div className="max-w-[820px] text-[28px] leading-[1.25] tracking-[-0.02em] md:text-[40px]">
            {children}
          </div>
          {links && (
            <div className="flex flex-wrap justify-center gap-3">
              {links.map((l, i) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`rounded-full px-6 py-3 text-sm font-medium transition-colors ${
                    i === 0
                      ? "bg-white text-black hover:bg-white/85"
                      : "text-white ring-1 ring-white/70 hover:bg-white/15"
                  }`}
                >
                  {l.label}
                </Link>
              ))}
            </div>
          )}
          <p className="text-xs text-white/60">{p.place}</p>
        </div>
      </div>
    </section>
  );
}

export function NextPages({ links }: { links: { label: string; href: string; image: PhotoKey }[] }) {
  return (
    <section className="gutter w-full py-12 md:py-20">
      <div className="page-x grid gap-2 md:grid-cols-2">
        {links.map((l) => {
          const p = photo(l.image);
          return (
            <Link
              key={l.href}
              href={l.href}
              className="group relative flex h-[320px] items-end overflow-hidden rounded-[10px] p-6"
            >
              <Image
                src={p.src}
                alt=""
                fill
                sizes="(min-width: 810px) 50vw, 100vw"
                className="object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
              <span className="relative flex items-center gap-2 text-2xl text-white">
                {l.label}
                <span aria-hidden className="transition-transform group-hover:translate-x-1">
                  →
                </span>
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
