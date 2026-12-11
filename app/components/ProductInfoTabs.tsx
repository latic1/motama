"use client";

import Link from "next/link";
import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import type { Faq } from "../data/products";
import { usePolicy } from "./ShopContent";
import { SizeChartTable } from "./SizeChartTable";
import type { ChartId } from "../data/size-chart";

type Props = {
  description?: string;
  fitNote?: string;
  alsoAvailable?: { label: string; href: string };
  care: string[];
  faqs: Faq[];
  /** Not set for one-size pieces. */
  chart?: ChartId;
};

const tabs = [
  "Description",
  "Size guide",
  "Care guide",
  "Shipping",
  "Returns",
] as const;
type Tab = (typeof tabs)[number];

const slug = (tab: Tab) => tab.toLowerCase().replace(/\s+/g, "-");

export function ProductInfoTabs(props: Props) {
  const [active, setActive] = useState<Tab>("Description");
  const id = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const tabId = (tab: Tab) => `${id}-tab-${slug(tab)}`;

  // Standard tab keys: Left/Right move between tabs, Home/End jump to the
  // first/last one.
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = tabs.indexOf(active);
    const forward = e.key === "ArrowRight";
    const back = e.key === "ArrowLeft";
    const next = forward
      ? (i + 1) % tabs.length
      : back
        ? (i - 1 + tabs.length) % tabs.length
        : e.key === "Home"
          ? 0
          : e.key === "End"
            ? tabs.length - 1
            : null;
    if (next === null) return;
    e.preventDefault();
    setActive(tabs[next]);
    tabRefs.current[next]?.focus();
  };

  return (
    <section className="gutter w-full pt-6 pb-16 md:pt-10">
      <div className="page-x flex flex-col gap-8 md:gap-10">
        <div
          role="tablist"
          aria-label="Product information"
          aria-orientation="horizontal"
          onKeyDown={onKeyDown}
          className="-mx-4 flex gap-6 overflow-x-auto border-b border-black/10 px-4 md:mx-0 md:gap-10 md:px-0"
        >
          {tabs.map((tab, i) => (
            <button
              key={tab}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={tabId(tab)}
              tabIndex={tab === active ? 0 : -1}
              aria-selected={tab === active}
              aria-controls={`${id}-panel`}
              onClick={() => setActive(tab)}
              className={`-mb-px cursor-pointer border-b-2 pt-1 pb-3.5 text-[15px] whitespace-nowrap transition-colors md:text-base ${
                tab === active
                  ? "border-black font-medium text-black"
                  : "border-transparent text-muted hover:text-black"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div
          role="tabpanel"
          id={`${id}-panel`}
          aria-labelledby={tabId(active)}
          tabIndex={0}
          className="min-w-0 text-base leading-[1.7] text-black/75 outline-none"
        >
          {active === "Description" && <DescriptionPanel {...props} />}
          {active === "Size guide" && !props.chart && <p>This piece comes in one size.</p>}
          {active === "Size guide" && props.chart && (
            <div className="flex flex-col gap-5">
              <p>
                Find your size using your body measurements below. If
                you&apos;re between sizes, choose the larger one for a relaxed
                fit.
              </p>
              <SizeChartTable chart={props.chart} />
              <Link
                href="/size-chart"
                className="self-start text-black underline underline-offset-4"
              >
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

function DescriptionPanel({
  description,
  fitNote,
  alsoAvailable,
  faqs,
}: Props) {
  return (
    // Text on the left, questions on the right from tablet width up.
    <div className="grid gap-10 md:grid-cols-2 md:gap-16 xl:gap-24">
      <div className="flex flex-col gap-3">
        <p className="text-lg leading-[1.6] text-black">{description ?? "Full product details are coming soon."}</p>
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
        <h2 className="text-sm leading-[1.4] tracking-[0.04em] text-black uppercase">
          Before you order
        </h2>
        <div className="divide-y divide-black/10 border-y border-black/10">
          {faqs.map((faq) => (
            <details key={faq.q} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-black hover:text-sale [&::-webkit-details-marker]:hidden">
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
  const page = usePolicy(slug);
  if (!page) return null;
  return (
    <div className="flex max-w-[760px] flex-col gap-6">
      {page.sections.map((s, i) => (
        <div key={i} className="flex flex-col gap-2">
          {s.heading && <h3 className="font-medium text-black">{s.heading}</h3>}
          {s.paragraphs.map((t, k) => (
            <p key={k}>{t}</p>
          ))}
          {s.list.length > 0 && <Bullets items={s.list} />}
        </div>
      ))}
      <Link
        href={`/${slug}`}
        className="self-start text-black underline underline-offset-4"
      >
        Read the full {page.title.toLowerCase()} policy
      </Link>
    </div>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="flex list-disc flex-col gap-1.5 pl-5 marker:text-black/30">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}
