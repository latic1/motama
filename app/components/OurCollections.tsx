import Image from "next/image";
import Link from "next/link";

const collections = [
  {
    title: "Women collection",
    tagline: "Soft tailoring, easy layers",
    href: "/women",
    image: "/images/products/minimalist-fashion-models.jpg",
    alt: "Two women in cream and white outfits",
    focus: "object-[50%_4%]",
    // Tall card on the left
    className: "md:row-span-2",
  },
  {
    title: "Men collection",
    tagline: "Clean lines, everyday staples",
    href: "/men",
    image: "/images/products/minimalist-fashion-outfit.jpg",
    alt: "A man in a long beige coat",
    focus: "object-[50%_18%]",
    className: "",
  },
  {
    title: "All products",
    tagline: "Every piece in one place",
    href: "/all-products",
    image: "/images/products/woman-sophisticated-outfit.jpg",
    alt: "A woman in a green coat and cream trousers",
    focus: "object-[50%_25%]",
    className: "",
  },
];

export function OurCollections() {
  return (
    <section className="gutter w-full pt-12">
      <div className="page-x flex flex-col gap-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <h2 className="text-[32px] leading-[1.2] font-semibold">Our collections</h2>
          <p className="text-sm leading-[1.6] text-muted">
            Get inspired, from one unique style to another.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2 md:h-[728px] md:grid-cols-2 md:grid-rows-2">
          {collections.map((c) => (
            <Link
              key={c.title}
              href={c.href}
              className={`group relative h-[420px] overflow-hidden rounded-[10px] bg-surface md:h-auto ${c.className}`}
            >
              <Image
                src={c.image}
                alt={c.alt}
                fill
                sizes="(min-width: 1440px) 676px, (min-width: 810px) 50vw, 100vw"
                className={`object-cover ${c.focus} transition-transform duration-700 ease-out group-hover:scale-[1.03]`}
              />
              {/* Soft white fade behind the title keeps it readable on any photo */}
              <div
                aria-hidden
                className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-white/80 to-transparent"
              />
              <h3 className="absolute top-5 left-6 text-2xl leading-[1.3] font-medium">
                {c.title}
              </h3>

              {/* Slides up on hover; always shown on touch-sized screens */}
              <div className="absolute inset-x-0 bottom-0 flex items-center gap-4 bg-black/25 px-6 py-5 backdrop-blur-md transition-transform duration-500 ease-out md:translate-y-full md:group-hover:translate-y-0 md:group-focus-visible:translate-y-0">
                <span className="rounded-full bg-white px-5 py-2.5 text-sm leading-none font-medium text-black">
                  Shop collection
                </span>
                <span className="text-sm text-white">{c.tagline}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
