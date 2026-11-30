import type { ReactNode } from "react";
import { getInfoPage, type InfoSlug } from "../data/info-pages";
import { SiteShell } from "./SiteShell";
import { PageBanner } from "./sections";

export function InfoPageLayout({
  slug,
  children,
}: {
  slug: InfoSlug;
  /** Extra content after the sections, e.g. the contact form. */
  children?: ReactNode;
}) {
  const page = getInfoPage(slug);

  return (
    <SiteShell>
      <PageBanner title={page.title} />

      <div className="gutter w-full pt-12 pb-12">
        <div className="page-x">
          <article className="flex max-w-[720px] flex-col gap-8">
            <p className="text-lg leading-[1.6]">{page.intro}</p>
            {page.sections.map((section) => (
              <section key={section.heading} className="flex flex-col gap-3">
                <h2 className="text-xl leading-[1.4] font-medium">{section.heading}</h2>
                {"paragraphs" in section &&
                  section.paragraphs?.map((text) => (
                    <p key={text} className="text-base leading-[1.6] text-black/75">
                      {text}
                    </p>
                  ))}
                {"list" in section && section.list && (
                  <ul className="flex list-disc flex-col gap-1.5 pl-5 text-base leading-[1.6] text-black/75 marker:text-black/30">
                    {section.list.map((item) => (
                      <li key={item}>{item}</li>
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
