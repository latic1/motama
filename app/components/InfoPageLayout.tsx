import type { ReactNode } from "react";
import type { InfoSlug } from "../data/info-pages";
import { getShopContent } from "../lib/content";
import { SiteShell } from "./SiteShell";
import { PageBanner } from "./sections";

export async function InfoPageLayout({
  slug,
  children,
}: {
  slug: InfoSlug;
  /** Extra content after the sections, e.g. the contact form. */
  children?: ReactNode;
}) {
  // The owner's wording from Admin → Content → Policies, or the built-in copy.
  const { content } = await getShopContent();
  const page = content.policies.find((p) => p.slug === slug)!;

  return (
    <SiteShell>
      <PageBanner title={page.title} />

      <div className="gutter w-full pt-12 pb-12">
        <div className="page-x">
          <article className="flex max-w-[720px] flex-col gap-8">
            <p className="text-lg leading-[1.6]">{page.intro}</p>
            {page.sections.map((section, i) => (
              <section key={i} className="flex flex-col gap-3">
                {section.heading && <h2 className="text-xl leading-[1.4] font-medium">{section.heading}</h2>}
                {section.paragraphs.map((text, k) => (
                  <p key={k} className="text-base leading-[1.6] text-black/75">
                    {text}
                  </p>
                ))}
                {section.list.length > 0 && (
                  <ul className="flex list-disc flex-col gap-1.5 pl-5 text-base leading-[1.6] text-black/75 marker:text-black/30">
                    {section.list.map((item, k) => (
                      <li key={k}>{item}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
            {children}
          </article>
        </div>
      </div>
    </SiteShell>
  );
}
