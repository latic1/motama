import Image from "next/image";
import { photoCredits } from "../data/photos";
import { PageBanner } from "./sections";

export function PhotoCreditsContent() {
  return (
    <>
      <PageBanner title="Photo credits" />
      <section className="gutter w-full pt-12 pb-20">
        <div className="page-x flex flex-col gap-10">
          <div className="flex flex-col gap-4">
            <p className="max-w-[720px] text-base leading-[1.7] text-black/75">
              Photos of northern Ghana on this site come from Wikimedia Commons
              and are used under the licences listed below. Thank you to every
              photographer who shared their work.
            </p>
          </div>
          <ul className="grid gap-x-2 gap-y-8 sm:grid-cols-2 md:grid-cols-4">
            {photoCredits.map((c) => (
              <li key={c.file} className="flex flex-col gap-3">
                <div className="relative aspect-[4/3] overflow-hidden rounded-[10px] bg-surface">
                  <Image
                    src={c.file}
                    alt=""
                    fill
                    sizes="(min-width: 810px) 25vw, 50vw"
                    className="object-cover"
                  />
                </div>
                <div className="flex flex-col gap-1 text-sm leading-[1.5]">
                  <a
                    href={c.source}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium underline-offset-4 hover:underline"
                  >
                    {c.title}
                  </a>
                  <p className="text-muted">
                    By {c.author || "unknown"} ·{" "}
                    {c.licenseUrl ? (
                      <a
                        href={c.licenseUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline underline-offset-4"
                      >
                        {c.license}
                      </a>
                    ) : (
                      c.license
                    )}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
