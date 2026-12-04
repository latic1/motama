import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";

export const inputClass =
  "h-11 w-full rounded-[2px] bg-white px-3 text-base ring-1 ring-black/15 outline-none ring-inset placeholder:text-black/60 focus-visible:ring-black";

export const textareaClass =
  "w-full resize-y rounded-[2px] bg-white p-3 text-base ring-1 ring-black/15 outline-none ring-inset placeholder:text-black/60 focus-visible:ring-black";

export function Field({
  label,
  hint,
  ...input
}: { label: string; hint?: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-2">
      <span className="text-sm font-medium">
        {label}
        {!input.required && <span className="font-normal text-muted"> (optional)</span>}
      </span>
      <input {...input} className={inputClass} />
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function SelectField({
  label,
  children,
  ...select
}: { label: string; children: ReactNode } & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <label className="flex flex-col gap-2">
      <span className="text-sm font-medium">{label}</span>
      <select {...select} className={`${inputClass} cursor-pointer`}>
        {children}
      </select>
    </label>
  );
}

export function PrimaryButton({
  children,
  ...button
}: { children: ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...button}
      className={`h-11 cursor-pointer rounded-[2px] bg-black px-8 text-sm font-medium text-white transition-opacity hover:opacity-85 disabled:cursor-default disabled:opacity-40 ${button.className ?? ""}`}
    >
      {children}
    </button>
  );
}

export function SecondaryButton({
  children,
  ...button
}: { children: ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...button}
      className={`h-11 cursor-pointer rounded-[2px] px-6 text-sm font-medium ring-1 ring-black transition-colors ring-inset hover:bg-black hover:text-white ${button.className ?? ""}`}
    >
      {children}
    </button>
  );
}

/** Explains that accounts/checkout are a demo, shown on the relevant pages. */
export function DemoNotice({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-[10px] bg-surface px-4 py-3 text-sm leading-[1.6] text-black/70">
      <span className="font-medium text-black">Demo: </span>
      {children}
    </p>
  );
}

export const REGIONS = [
  "Greater Accra",
  "Ashanti",
  "Northern",
  "Upper East",
  "Upper West",
  "North East",
  "Savannah",
  "Bono",
  "Bono East",
  "Ahafo",
  "Central",
  "Eastern",
  "Oti",
  "Volta",
  "Western",
  "Western North",
];
