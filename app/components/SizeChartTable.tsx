"use client";

import type { ChartId } from "../lib/content-types";
import { useSizeChart } from "./ShopContent";

/** One of the owner's size charts (Admin → Content → Size charts). */
export function SizeChartTable({ chart = "women" }: { chart?: ChartId }) {
  const { rows, measures: groups } = useSizeChart(chart);
  return (
    <div className="w-full overflow-x-auto rounded-[10px] ring-1 ring-surface">
      <table className="w-full min-w-[720px] border-collapse text-left text-sm">
        <thead className="bg-black text-white">
          <tr className="border-b border-white/15">
            <th scope="col" className="px-4 py-4 font-semibold">
              <span className="sr-only">Size</span>
            </th>
            <th scope="col" className="px-4 py-4 font-semibold">Sizes (UK)</th>
            <th scope="col" className="px-4 py-4 font-semibold">Sizes (US)</th>
            {groups.map((g) => (
              <th
                key={g}
                scope="colgroup"
                colSpan={2}
                className="border-l border-white/15 px-4 py-4 font-semibold uppercase"
              >
                {g}
              </th>
            ))}
          </tr>
          <tr>
            <td colSpan={3} />
            {groups.map((g) => (
              <Units key={g} />
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-surface even:bg-surface">
              <th scope="row" className="px-4 py-3.5 font-normal uppercase">
                {row.label}
              </th>
              <td className="px-4 py-3.5">{row.uk}</td>
              <td className="px-4 py-3.5">{row.us}</td>
              {[row.bust, row.waist, row.hips].map(([inches, cm], i) => (
                <Measure key={i} inches={inches} cm={cm} />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Units() {
  return (
    <>
      <th scope="col" className="border-l border-white/15 px-4 py-3 font-normal">
        Inches
      </th>
      <th scope="col" className="px-4 py-3 font-normal">
        cm
      </th>
    </>
  );
}

function Measure({ inches, cm }: { inches: number; cm: number }) {
  return (
    <>
      <td className="border-l border-surface px-4 py-3.5">{inches}</td>
      <td className="px-4 py-3.5">{cm}</td>
    </>
  );
}
