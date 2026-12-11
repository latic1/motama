"use client";

import Image from "next/image";
import Link from "next/link";
import {
  useEffect,
  useId,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { BackIcon, DownIcon, PhotoIcon, SearchIcon } from "./icons";

// Shared building blocks for every admin screen. Tap targets are at least 44px
// tall, because most of this will be used on a phone.

export const btn = {
  primary:
    "inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-[2px] bg-black px-4 text-[15px] font-medium text-white transition-colors hover:bg-black/80 disabled:cursor-not-allowed disabled:bg-black/30",
  secondary:
    "inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-[2px] border border-black/15 bg-white px-4 text-[15px] font-medium transition-colors hover:border-black disabled:cursor-not-allowed disabled:text-black/40",
  quiet:
    "inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-[2px] px-3 text-[15px] font-medium transition-colors hover:bg-surface",
  danger:
    "inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-[2px] border border-sale/30 bg-white px-4 text-[15px] font-medium text-sale transition-colors hover:border-sale",
  icon: "inline-flex size-11 cursor-pointer items-center justify-center rounded-[2px] transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-30",
};

export const inputClass =
  "h-11 w-full rounded-[2px] border border-black/15 bg-white px-3 text-[16px] outline-none transition-colors placeholder:text-black/35 focus:border-black";

export function PageHeader({
  title,
  back,
  eyebrow,
  actions,
}: {
  title: ReactNode;
  back?: { href: string; label: string };
  eyebrow?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 pb-5 md:pb-7">
      {back && (
        <Link
          href={back.href}
          className="-ml-1 inline-flex w-fit items-center gap-1 text-sm text-muted hover:text-black"
        >
          <BackIcon className="size-4" />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          {eyebrow && <div className="text-sm text-muted">{eyebrow}</div>}
          <h1 className="text-[26px] leading-[1.15] font-semibold tracking-[-0.01em] md:text-[32px]">
            {title}
          </h1>
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export function Card({
  title,
  aside,
  children,
  className = "",
}: {
  title?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`flex flex-col gap-4 rounded-[2px] border border-black/10 bg-white p-4 md:p-5 ${className}`}>
      {(title || aside) && (
        <div className="flex items-center justify-between gap-3">
          {title && <h2 className="text-[17px] font-semibold">{title}</h2>}
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

export function Field({
  label,
  hint,
  children,
  className = "",
}: {
  label: string;
  hint?: ReactNode;
  children: (id: string) => ReactNode;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children(id)}
      {hint && <p className="text-[13px] leading-snug text-muted">{hint}</p>}
    </div>
  );
}

export function TextField({
  label,
  hint,
  className,
  ...props
}: { label: string; hint?: ReactNode } & ComponentProps<"input">) {
  return (
    <Field label={label} hint={hint} className={className}>
      {(id) => <input id={id} className={inputClass} {...props} />}
    </Field>
  );
}

export function MoneyField({
  label,
  hint,
  value,
  onChange,
  prefix = "GH₵",
  className,
}: {
  label: string;
  hint?: ReactNode;
  value: number | null;
  onChange: (v: number | null) => void;
  prefix?: string;
  className?: string;
}) {
  // Keep what's typed, so "12." or "." stay on screen until the amount is complete.
  const show = (v: number | null) => (v === null ? "" : String(v));
  const [text, setText] = useState(() => show(value));
  const [last, setLast] = useState(value);
  if (value !== last) {
    setLast(value);
    const typed = text === "" ? null : Number(text);
    if (typed !== value) setText(show(value));
  }
  return (
    <Field label={label} hint={hint} className={className}>
      {(id) => (
        <div className="flex h-11 items-center rounded-[2px] border border-black/15 bg-white focus-within:border-black">
          <span className="pl-3 text-[15px] text-muted">{prefix}</span>
          <input
            id={id}
            inputMode="decimal"
            className="h-full w-full bg-transparent px-2 text-[16px] tabular-nums outline-none"
            value={text}
            onChange={(e) => {
              const v = e.target.value.replace(/[^\d.]/g, "");
              setText(v);
              if (v === "") return onChange(null);
              const n = Number(v);
              if (Number.isFinite(n)) onChange(n);
            }}
          />
        </div>
      )}
    </Field>
  );
}

export function TextArea({
  label,
  hint,
  className,
  rows = 4,
  ...props
}: { label: string; hint?: ReactNode } & ComponentProps<"textarea">) {
  return (
    <Field label={label} hint={hint} className={className}>
      {(id) => (
        <textarea
          id={id}
          rows={rows}
          className="w-full rounded-[2px] border border-black/15 bg-white px-3 py-2.5 text-[16px] leading-relaxed outline-none transition-colors placeholder:text-black/35 focus:border-black"
          {...props}
        />
      )}
    </Field>
  );
}

export function Select({
  label,
  hint,
  options,
  className,
  ...props
}: {
  label: string;
  hint?: ReactNode;
  options: { value: string; label: string }[];
} & ComponentProps<"select">) {
  return (
    <Field label={label} hint={hint} className={className}>
      {(id) => (
        <div className="relative">
          <select id={id} className={`${inputClass} cursor-pointer appearance-none pr-9`} {...props}>
            {options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <DownIcon className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2" />
        </div>
      )}
    </Field>
  );
}

/** On/off switch with its label; the whole row is tappable. */
export function Toggle({
  label,
  hint,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  hint?: ReactNode;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <label htmlFor={id} className={`flex flex-col gap-0.5 ${disabled ? "text-black/40" : "cursor-pointer"}`}>
        <span className="text-[15px] font-medium">{label}</span>
        {hint && <span className="text-[13px] leading-snug text-muted">{hint}</span>}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
          checked ? "bg-black" : "bg-black/15"
        }`}
      >
        <span
          className={`absolute top-1 left-1 size-5 rounded-full bg-white shadow-sm transition-transform motion-reduce:transition-none ${
            checked ? "translate-x-5" : ""
          }`}
        />
      </button>
    </div>
  );
}

export function Checkbox({
  label,
  checked,
  onChange,
  hint,
}: {
  label: ReactNode;
  checked: boolean;
  onChange: (v: boolean) => void;
  hint?: ReactNode;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 size-5 shrink-0 cursor-pointer accent-black"
      />
      <span className="flex flex-col gap-0.5">
        <span className="text-[15px] leading-snug">{label}</span>
        {hint && <span className="text-[13px] text-muted">{hint}</span>}
      </span>
    </label>
  );
}

type Tone = "neutral" | "good" | "bad" | "action" | "quiet";
const tones: Record<Tone, string> = {
  neutral: "bg-surface text-black",
  good: "bg-stock/10 text-stock",
  bad: "bg-sale/10 text-sale",
  action: "bg-ribbon text-black",
  quiet: "border border-black/15 text-muted",
};

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 text-[12px] font-medium whitespace-nowrap ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function SearchBox({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <div className="flex h-11 w-full items-center gap-2 rounded-[2px] border border-black/15 bg-white px-3 focus-within:border-black md:max-w-sm">
      <SearchIcon className="size-[18px] shrink-0 text-muted" />
      <input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-full w-full bg-transparent text-[16px] outline-none placeholder:text-black/40"
      />
    </div>
  );
}

/** Horizontal filter buttons; scrolls sideways on a phone. */
export function Chips<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; count?: number }[];
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.value)}
            className={`inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium whitespace-nowrap transition-colors ${
              on ? "border-black bg-black text-white" : "border-black/15 bg-white hover:border-black"
            }`}
          >
            {o.label}
            {o.count !== undefined && (
              <span className={`tabular-nums ${on ? "text-white/70" : "text-muted"}`}>{o.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Product photo in the shop's 4:5 shape. `size` is the width in px, or "fill" for the parent's width. */
export function Thumb({ src, alt = "", size = 48 }: { src?: string; alt?: string; size?: number | "fill" }) {
  const box =
    size === "fill"
      ? { className: "w-full aspect-[4/5]", style: undefined, sizes: "(min-width: 810px) 200px, 45vw" }
      : { className: "shrink-0", style: { width: size, height: size * 1.25 }, sizes: `${size * 2}px` };
  if (!src)
    return (
      <div style={box.style} className={`flex items-center justify-center rounded-[2px] bg-surface text-black/30 ${box.className}`}>
        <PhotoIcon className="size-5" />
      </div>
    );
  return (
    <div style={box.style} className={`relative overflow-hidden rounded-[2px] bg-surface ${box.className}`}>
      <Image src={src} alt={alt} fill sizes={box.sizes} unoptimized={src.startsWith("blob:")} className="object-cover" />
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-[2px] border border-dashed border-black/15 px-6 py-12 text-center">
      <p className="text-[17px] font-semibold">{title}</p>
      {children && <div className="max-w-sm text-[15px] text-muted">{children}</div>}
    </div>
  );
}

/**
 * Save/cancel bar: sticks above the phone tab bar, so the Save button is
 * always within reach on long forms.
 */
export function SaveBar({
  dirty,
  onSave,
  onDiscard,
  saveLabel = "Save changes",
  extra,
}: {
  dirty: boolean;
  /** May return a promise; an error message (string) is shown instead of "Saved". */
  onSave: () => void | string | Promise<void | string>;
  onDiscard?: () => void;
  saveLabel?: string;
  extra?: ReactNode;
}) {
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(false), 2500);
    return () => clearTimeout(t);
  }, [saved]);
  return (
    <div className="sticky bottom-[calc(64px+env(safe-area-inset-bottom))] z-20 -mx-4 mt-6 border-t border-black/10 bg-white/95 px-4 py-3 backdrop-blur md:-mx-8 md:px-8 lg:bottom-0">
      <div className="flex items-center justify-end gap-2">
        <p aria-live="polite" className="mr-auto text-sm text-muted">
          {busy ? (
            "Saving…"
          ) : error ? (
            <span className="text-sale">{error}</span>
          ) : saved ? (
            "Saved"
          ) : dirty ? (
            "Unsaved changes"
          ) : (
            ""
          )}
        </p>
        {extra}
        {onDiscard && dirty && (
          <button type="button" className={btn.quiet} onClick={onDiscard}>
            Discard
          </button>
        )}
        <button
          type="button"
          className={btn.primary}
          disabled={!dirty || busy}
          onClick={async () => {
            setBusy(true);
            setError("");
            try {
              const problem = await onSave();
              if (typeof problem === "string") setError(problem);
              else setSaved(true);
            } catch {
              setError("Couldn't save just now. Try again in a moment.");
            } finally {
              setBusy(false);
            }
          }}
        >
          {saveLabel}
        </button>
      </div>
    </div>
  );
}

/** Keeps a working copy of something until Save, and says whether it changed. */
export function useDraft<T>(source: T) {
  const [draft, setDraft] = useState<T>(source);
  const [base, setBase] = useState<T>(source);
  // When the saved copy changes elsewhere (or loads from storage), start over from it.
  if (source !== base) {
    setBase(source);
    setDraft(source);
  }
  const dirty = JSON.stringify(draft) !== JSON.stringify(source);
  return { draft, setDraft, dirty, discard: () => setDraft(source) };
}

/** Two-step button for actions that can't be undone. */
export function ConfirmButton({
  label,
  confirmLabel,
  onConfirm,
  className = btn.danger,
}: {
  label: string;
  confirmLabel: string;
  onConfirm: () => void;
  className?: string;
}) {
  const [asking, setAsking] = useState(false);
  if (!asking)
    return (
      <button type="button" className={className} onClick={() => setAsking(true)}>
        {label}
      </button>
    );
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        className="inline-flex h-11 cursor-pointer items-center rounded-[2px] bg-sale px-4 text-[15px] font-medium text-white"
        onClick={() => {
          setAsking(false);
          onConfirm();
        }}
      >
        {confirmLabel}
      </button>
      <button type="button" className={btn.quiet} onClick={() => setAsking(false)}>
        Keep it
      </button>
    </span>
  );
}

/** Small grey label + value pair, for read-only details. */
export function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className="text-[15px]">
        {/* ?? keeps a real 0 visible; empty text counts as not given */}
        {(children === "" ? null : children) ?? <span className="text-black/35">Not given</span>}
      </dd>
    </div>
  );
}
