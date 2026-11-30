"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { getInfoPage, type InfoSection } from "../data/info-pages";
import type { Faq } from "../data/products";
import { SizeChartTable } from "./SizeChartTable";

type Props = {
  description?: string;
  fitNote?: string;
  alsoAvailable?: { label: string; href: string };
  care: string[];
  faqs: Faq[];
};

const tabs = ["Description", "Size guide", "Care guide", "Shipping", "Returns"] as const;
type Tab = (typeof tabs)[number];

export function ProductInfoTabs(props: Props) {
  const [active, setActive] = useState<Tab>("Description");
  const id = useId();

  return (
    <section className="gutter w-full py-12">
      <div className="page-x flex flex-col gap-8 md:flex-row md:gap-16">
        <div
          role="tablist"
          aria-label="Product information"
          aria-orientation="vertical"
          className="flex shrink-0 gap-1 overflow-x-auto md:w-[200px] md:flex-col"
        >
          {tabs.map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              id={`${id}-${tab}`}
              aria-selected={tab === active}
              aria-controls={`${id}-panel`}
              onClick={() => setActive(tab)}
              className={`cursor-pointer rounded-full px-4 py-2 text-left text-sm whitespace-nowrap transition-colors md:rounded-[10px] ${
                tab === active ? "bg-black font-medium text-white" : "hover:bg-surface"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div
          role="tabpanel"
          id={`${id}-panel`}
          aria-labelledby={`${id}-${active}`}
          className="min-w-0 flex-1 text-base leading-[1.7] text-black/75"
        >
          {active === "Description" && <DescriptionPanel {...props} />}
          {active === "Size guide" && (
            <div className="flex flex-col gap-5">
              <p>
                Find your size using your body measurements below. If you&apos;re between
                sizes, choose the larger one for a relaxed fit.
              </p>
              <SizeChartTable />
              <Link href="/size-chart" className="self-start text-black underline underline-offset-4">
                How to measure and made to measure
              </Link>
            </div>
          )}
          {active === "Care guide" && <Bullets items={props.care} />}
          {active === "Shipping" && <InfoSummary slug="shipping" />}
          {active === "Returns" && <InfoSummary slug="returns" />}
        </div>
      </div>
    </section>
  );
}

function DescriptionPanel({ description, fitNote, alsoAvailable, faqs }: Props) {
  return (
    <div className="flex max-w-[760px] flex-col gap-10">
      <div className="flex flex-col gap-3">
        <p>{description ?? "Full product details are coming soon."}</p>
        {fitNote && <p className="italic">{fitNote}</p>}
        {alsoAvailable && (
          <p className="italic">
            Also available in{" "}
            <Link href={alsoAvailable.href} className="text-black underline">
              {alsoAvailable.label}
            </Link>
            .
          </p>
        )}
      </div>

      <div className="flex flex-col gap-4">
        <h2 className="text-xl leading-[1.4] font-medium text-black">Before you order</h2>
        <div className="divide-y divide-surface border-y border-surface">
          {faqs.map((faq) => (
            <details key={faq.q} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-black [&::-webkit-details-marker]:hidden">
                {faq.q}
                <span
                  aria-hidden
                  className="text-xl leading-none font-light transition-transform duration-200 group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="pt-3">{faq.a}</p>
            </details>
          ))}
        </div>
      </div>
    </div>
  );
}

function InfoSummary({ slug }: { slug: "shipping" | "returns" }) {
  const page = getInfoPage(slug);
  return (
    <div className="flex max-w-[760px] flex-col gap-6">
      {page.sections.map((s: InfoSection) => (
        <div key={s.heading} className="flex flex-col gap-2">
          <h3 className="font-medium text-black">{s.heading}</h3>
          {s.paragraphs?.map((t) => <p key={t}>{t}</p>)}
          {s.list && <Bullets items={s.list} />}
        </div>
      ))}
      <Link href={`/${slug}`} className="self-start text-black underline underline-offset-4">
        Read the full {page.title.toLowerCase()} policy
      </Link>
    </div>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="flex list-disc flex-col gap-1.5 pl-5 marker:text-black/30">
      {items.map((i) => (
        <li key={i}>{i}</li>
      ))}
    </ul>
  );
}
