import Image from "next/image";
import Link from "next/link";
import { photo, type PhotoKey } from "../data/photos";
import { NextPages, PhotoStatement, StoryHero, TextWithImage } from "./story";
import { PageBanner } from "./sections";

const steps: { title: string; body: string; image: PhotoKey }[] = [
  {
    title: "Thread",
    body: "Cotton is spun into thread, then stretched, dyed and hung out to dry in the sun.",
    image: "thread-on-loom",
  },
  {
    title: "Weaving",
    body: "On a hand loom, the weaver passes the thread back and forth to build a long, narrow strip of cloth.",
    image: "strip-weaving",
  },
  {
    title: "Pattern",
    body: "Stripes and checks come from the order of the coloured threads, set by the weaver as she works.",
    image: "motama-weaving",
  },
  {
    title: "Joining",
    body: "The strips are sewn together edge to edge to make the cloth we cut and tailor into each piece.",
    image: "smock-making",
  },
];

export function TheClothContent() {
  return (
    <>
      <PageBanner title="The cloth" />
      <StoryHero
        image="female-weaver-1"
        title="Handwoven, strip by strip"
        intro="The cloth behind every Mottama piece is woven by hand in northern Ghana, the same cloth used for generations to make the fugu smock."
      />

      <section className="gutter w-full py-16 md:py-24">
        <div className="page-x flex flex-col gap-10">
          <div className="flex flex-col gap-3">
            <p className="text-sm font-medium tracking-[0.12em] uppercase">From cotton to cloth</p>
            <h2 className="text-[32px] leading-[1.15] tracking-[-0.02em] md:text-[40px]">
              How our cloth is made
            </h2>
          </div>
          <ol className="grid gap-8 md:grid-cols-4 md:gap-2">
            {steps.map((s, i) => {
              const p = photo(s.image);
              return (
                <li key={s.title} className="flex flex-col gap-4">
                  <div className="relative aspect-[3/4] overflow-hidden rounded-[10px]">
                    <Image
                      src={p.src}
                      alt={p.alt}
                      fill
                      sizes="(min-width: 810px) 25vw, 100vw"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex flex-col gap-2 md:pr-6">
                    <p className="text-sm text-muted">0{i + 1}</p>
                    <h3 className="text-xl font-medium">{s.title}</h3>
                    <p className="text-base leading-[1.6] text-black/75">{s.body}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <TextWithImage image="fugu-worn" eyebrow="Colour" title="The colours of the north">
        <p>
          Southern Ghana&apos;s kente is known for bold, bright colours. The cloth of the north
          traditionally speaks more quietly: indigo blues, earthy browns, black and white,
          woven into stripes and checks.
        </p>
        <p>
          We keep that spirit in our collections, and add colour where a piece calls for it,
          always woven into the cloth rather than printed on top.
        </p>
      </TextWithImage>

      <TextWithImage image="weaver-woman" eyebrow="Character" title="No two pieces alike" reverse>
        <p>
          Because every strip is woven by hand, small differences in tension, colour and
          pattern are part of the cloth. They&apos;re the mark of the person who made it, not a
          flaw.
        </p>
        <p>
          Handwoven cotton softens with every wash. Wash it cold, dry it flat and it will last
          for years.
        </p>
        <Link href="/all-products" className="self-start text-black underline underline-offset-4">
          Shop the collection
        </Link>
      </TextWithImage>

      <PhotoStatement
        image="mole-harmattan"
        links={[
          { label: "Meet the weavers", href: "/the-weavers" },
          { label: "Our story", href: "/about" },
        ]}
      >
        Every length of cloth is woven by hand, and carries the north with it.
      </PhotoStatement>

      <NextPages
        links={[
          { label: "Our story", href: "/about", image: "tongo-hills-green" },
          { label: "Meet the weavers", href: "/the-weavers", image: "tamale-weaving" },
        ]}
      />
    </>
  );
}
