import Image from "next/image";
import Link from "next/link";
import { getShopContent } from "../lib/content";
import { chartView } from "../lib/content-types";
import { PageBanner } from "./sections";
import { SizeChartTable } from "./SizeChartTable";

// Sample copy for the made-to-measure service; adjust times and pricing to
// match what you actually offer.
const steps = [
  {
    title: "Send your measurements",
    body: "Can't find your size in the chart? Message us your measurements using the guide above.",
  },
  {
    title: "We confirm the details",
    body: "We reply within one working day to confirm your measurements, any fit preferences, and the price before we start.",
  },
  {
    title: "Your piece is made",
    body: "Our makers cut and sew your garment to your exact measurements. This takes up to two weeks.",
  },
  {
    title: "Final fit",
    body: "If anything needs adjusting when it arrives, let us know and we'll work with you until it fits perfectly.",
  },
];

export async function SizeChartContent() {
  // The owner's charts (Admin → Content → Size charts); an empty one is hidden.
  const { content } = await getShopContent();
  const sizeCharts = { women: chartView("women", content.sizeCharts.women), men: chartView("men", content.sizeCharts.men) };
  const charts = (["women", "men"] as const).filter((id) => sizeCharts[id].rows.length > 0);
  return (
    <>
      <PageBanner title="Size chart" />
      <section className="gutter w-full pt-12">
        <div className="page-x flex flex-col gap-12">
          {charts.map((id) => (
            <div key={id} id={id} className="flex scroll-mt-28 flex-col gap-4">
              <h2 className="text-[28px] leading-[1.2]">{sizeCharts[id].title}</h2>
              <SizeChartTable chart={id} />
            </div>
          ))}
        </div>
      </section>

      <section className="gutter w-full py-16">
        <div className="page-x grid items-center gap-8 md:grid-cols-2 md:gap-12">
          <div className="relative aspect-square overflow-hidden rounded-[10px]">
            <Image
              src="/images/products/minimalist-fashion-models.jpg"
              alt="Two models in tailored cream outfits"
              fill
              sizes="(min-width: 810px) 50vw, 100vw"
              className="object-cover object-[50%_20%]"
            />
          </div>
          <div className="flex flex-col gap-6 text-base leading-[1.7] text-black/75">
            <h2 className="text-[28px] leading-[1.2] text-black">How to measure</h2>
            <p>
              Use a soft tape measure and measure over light clothing. Keep the tape
              snug but not tight, and compare your numbers with the charts above.
            </p>
            {(["women", "men"] as const).map((id) => (
              <div key={id} className="flex flex-col gap-3">
                <h3 className="text-sm tracking-[0.04em] text-black uppercase">{sizeCharts[id].title}</h3>
                <dl className="flex flex-col gap-4">
                  {sizeCharts[id].tips.map((t, i) => (
                    <div key={i}>
                      <dt className="font-medium text-black">{t.name}</dt>
                      <dd>{t.how}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
            <p>
              Between two sizes? Choose the larger one for a relaxed fit, or let us
              make it for you with our made-to-measure service below.
            </p>
          </div>
        </div>
      </section>

      <section className="gutter w-full pb-16">
        <div className="page-x grid items-center gap-8 md:grid-cols-2 md:gap-12">
          <div className="flex flex-col gap-6 text-base leading-[1.7] text-black/75 md:order-1">
            <h2 className="text-[28px] leading-[1.2] text-black">Made to measure</h2>
            <p>
              Looking for the perfect fit? If you&apos;re between sizes or simply want a
              piece that&apos;s truly yours, we can make it to your exact measurements,
              with the same care and attention as every Mottama garment.
            </p>
            <p className="italic">
              Made-to-measure pieces can take up to two weeks, depending on the item.
            </p>
            <h3 className="font-medium text-black">How it works</h3>
            <ol className="flex flex-col gap-3">
              {steps.map((s, i) => (
                <li key={s.title} className="flex gap-3">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-black text-xs font-medium text-white">
                    {i + 1}
                  </span>
                  <p>
                    <span className="font-medium text-black">{s.title}: </span>
                    {s.body}
                  </p>
                </li>
              ))}
            </ol>
            <Link
              href="/contact"
              className="self-start rounded-[2px] bg-black px-6 py-3 text-sm font-medium text-white transition-opacity hover:opacity-85"
            >
              Send us a message ↗
            </Link>
          </div>
          <div className="relative aspect-[4/5] overflow-hidden rounded-[10px] md:order-2">
            <Image
              src="/images/products/woman-beige-suit.jpg"
              alt="A woman in a tailored beige suit"
              fill
              sizes="(min-width: 810px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>
    </>
  );
}
