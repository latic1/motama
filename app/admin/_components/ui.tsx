"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useState, type ComponentProps, type ReactNode } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge as BadgeBase } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card as CardBase, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox as CheckboxBase } from "@/components/ui/checkbox";
import { Empty as EmptyBase, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Field as FieldBase, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "cn";
import { BackIcon, PhotoIcon, SearchIcon } from "./icons";

// The admin's own building blocks, made from the shadcn/ui components in
// /components/ui. Use these for labelled fields, cards and filters; for plain
// buttons and inputs, use shadcn's directly. Buttons and inputs are 44px tall
// on touch screens, because most of this will be used on a phone.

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
          className="-ml-1 inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-black"
        >
          <BackIcon className="size-4" />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          {eyebrow && <div className="text-sm text-muted-foreground">{eyebrow}</div>}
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
  className,
}: {
  title?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <CardBase className={cn("gap-4 py-4 md:py-5", className)}>
      {(title || aside) && (
        <CardHeader className="flex items-center justify-between gap-3 px-4 md:px-5">
          {title && (
            <CardTitle>
              <h2 className="text-base leading-snug">{title}</h2>
            </CardTitle>
          )}
          {aside}
        </CardHeader>
      )}
      <CardContent className="flex flex-col gap-4 px-4 md:px-5">{children}</CardContent>
    </CardBase>
  );
}

/** A list of rows in a card with no padding of its own: orders, products, menus. */
export const listClass = "divide-y rounded-xl border bg-card shadow-sm";

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: ReactNode;
  children: (id: string) => ReactNode;
  className?: string;
}) {
  const id = useId();
  return (
    <FieldBase className={cn("gap-2", className)}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {children(id)}
      {hint && <FieldDescription className="text-[13px] leading-snug">{hint}</FieldDescription>}
    </FieldBase>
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
      {(id) => <Input id={id} {...props} />}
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
        <InputGroup>
          <InputGroupAddon>{prefix}</InputGroupAddon>
          <InputGroupInput
            id={id}
            inputMode="decimal"
            className="tabular-nums"
            value={text}
            onChange={(e) => {
              const v = e.target.value.replace(/[^\d.]/g, "");
              setText(v);
              if (v === "") return onChange(null);
              const n = Number(v);
              if (Number.isFinite(n)) onChange(n);
            }}
          />
        </InputGroup>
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
      {/* Starts `rows` lines tall and grows with the text */}
      {(id) => <Textarea id={id} rows={rows} style={{ minHeight: `calc(${rows}lh + 18px)` }} {...props} />}
    </Field>
  );
}

/** The device's own list, which is easiest to use on a phone. */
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
} & Omit<ComponentProps<"select">, "size">) {
  return (
    <Field label={label} hint={hint} className={className}>
      {(id) => (
        <NativeSelect id={id} className="bg-background" {...props}>
          {options.map((o) => (
            <NativeSelectOption key={o.value} value={o.value}>
              {o.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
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
    <FieldBase orientation="horizontal" data-disabled={disabled} className="items-start justify-between gap-4">
      <FieldLabel htmlFor={id} className="flex-col items-start gap-0.5">
        {label}
        {hint && <span className="text-[13px] leading-snug font-normal text-muted-foreground">{hint}</span>}
      </FieldLabel>
      <Switch id={id} checked={checked} disabled={disabled} onCheckedChange={onChange} />
    </FieldBase>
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
    <Label className="min-h-11 cursor-pointer items-start gap-3 py-2 font-normal pointer-fine:min-h-9">
      <CheckboxBase checked={checked} onCheckedChange={(v) => onChange(v === true)} />
      <span className="flex flex-col gap-0.5">
        <span className="leading-snug">{label}</span>
        {hint && <span className="text-[13px] text-muted-foreground">{hint}</span>}
      </span>
    </Label>
  );
}

type Tone = "neutral" | "good" | "bad" | "action" | "quiet";
const tones: Record<Tone, string> = {
  neutral: "",
  good: "bg-stock/10 text-stock",
  bad: "bg-destructive/10 text-destructive",
  action: "bg-ribbon text-black",
  quiet: "text-muted-foreground",
};

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <BadgeBase variant={tone === "quiet" ? "outline" : "secondary"} className={tones[tone]}>
      {children}
    </BadgeBase>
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
    <InputGroup className="bg-background md:max-w-sm">
      <InputGroupAddon>
        <SearchIcon />
      </InputGroupAddon>
      <InputGroupInput
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </InputGroup>
  );
}

/** Black when chosen, for ToggleGroupItem. */
export const chosenClass =
  "bg-background data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground";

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
    <ToggleGroup
      type="single"
      variant="outline"
      spacing={2}
      aria-label={label}
      value={value}
      // Tapping the chosen one again would clear it; keep it chosen instead.
      onValueChange={(v) => v && onChange(v as T)}
      className="-mx-4 w-auto overflow-x-auto px-4 py-1 md:mx-0 md:flex-wrap md:px-0"
    >
      {options.map((o) => (
        <ToggleGroupItem key={o.value} value={o.value} className={cn("rounded-full px-3.5", chosenClass)}>
          {o.label}
          {o.count !== undefined && <span className="tabular-nums opacity-70">{o.count}</span>}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

/** Two choices side by side, one always chosen: Draft / Live, Paid / Not paid. */
export function Choices<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: string;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  label: string;
}) {
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      spacing={2}
      aria-label={label}
      value={value}
      onValueChange={(v) => v && onChange(v as T)}
      className="grid w-full grid-cols-2"
    >
      {options.map((o) => (
        <ToggleGroupItem key={o.value} value={o.value} className={cn("w-full", chosenClass)}>
          {o.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

/** Product photo in the shop's 4:5 shape. `size` is the width in px, or "fill" for the parent's width. */
export function Thumb({ src, alt = "", size = 48 }: { src?: string; alt?: string; size?: number | "fill" }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const box =
    size === "fill"
      ? { className: "w-full aspect-[4/5]", style: undefined, sizes: "(min-width: 810px) 200px, 45vw" }
      : { className: "shrink-0", style: { width: size, height: size * 1.25 }, sizes: `${size * 2}px` };
  const imageFailed = !!src && failedSrc === src;
  if (!src || imageFailed)
    return (
      <div
        style={box.style}
        role={imageFailed ? "img" : undefined}
        aria-label={imageFailed ? `Photo unavailable${alt ? `: ${alt}` : ""}` : undefined}
        className={`flex flex-col items-center justify-center gap-2 rounded-md bg-muted px-3 text-center text-muted-foreground/70 ${box.className}`}
      >
        <PhotoIcon className="size-5" />
        {size === "fill" && imageFailed && <span className="text-sm">Photo couldn&apos;t be loaded</span>}
      </div>
    );
  return (
    <div style={box.style} className={`relative overflow-hidden rounded-md bg-muted ${box.className}`}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={box.sizes}
        unoptimized={src.startsWith("blob:") || src.startsWith("https://")}
        onError={() => setFailedSrc(src)}
        className="object-cover"
      />
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <EmptyBase className="border">
      <EmptyHeader>
        <EmptyTitle>{title}</EmptyTitle>
        {children && <EmptyDescription>{children}</EmptyDescription>}
      </EmptyHeader>
    </EmptyBase>
  );
}

/** Something the owner should know about this page. */
export function Notice({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <Alert role="note" className={cn("mb-4", className)}>
      <AlertDescription className="block text-foreground">{children}</AlertDescription>
    </Alert>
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
  saveFailureMessage = "Couldn't save just now. Try again in a moment.",
  extra,
}: {
  dirty: boolean;
  /** May return a promise; an error message (string) is shown instead of "Saved". */
  onSave: () => void | string | Promise<void | string>;
  onDiscard?: () => void;
  saveLabel?: string;
  saveFailureMessage?: string;
  extra?: ReactNode;
}) {
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [refreshRequired, setRefreshRequired] = useState(false);
  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(false), 2500);
    return () => clearTimeout(t);
  }, [saved]);
  return (
    <div className="sticky bottom-[calc(64px+env(safe-area-inset-bottom))] z-20 -mx-4 mt-6 border-t border-border bg-white/95 px-4 py-3 backdrop-blur md:-mx-8 md:px-8 lg:bottom-0">
      <div className="flex items-center justify-end gap-2">
        <p aria-live="polite" aria-atomic="true" role={error ? "alert" : undefined} className="mr-auto text-sm text-muted-foreground">
          {busy ? (
            "Saving…"
          ) : error ? (
            <span className="text-destructive">{error}</span>
          ) : saved ? (
            "Saved"
          ) : dirty ? (
            "Unsaved changes"
          ) : (
            ""
          )}
        </p>
        {extra}
        {refreshRequired && (
          <Button type="button" variant="outline" onClick={() => window.location.reload()}>
            Refresh page
          </Button>
        )}
        {onDiscard && dirty && (
          <Button type="button" variant="ghost" onClick={onDiscard}>
            Discard
          </Button>
        )}
        <Button
          type="button"
          disabled={!dirty || busy}
          onClick={async () => {
            setBusy(true);
            setError("");
            setRefreshRequired(false);
            try {
              const problem = await onSave();
              if (typeof problem === "string") setError(problem);
              else setSaved(true);
            } catch (caught) {
              const staleAction =
                caught instanceof Error && /Failed to find Server Action|older or newer deployment/i.test(caught.message);
              setError(
                staleAction
                  ? "This page is from an older app version. Refresh to continue; unsaved changes may be lost."
                  : `${saveFailureMessage} Refreshing may discard your unsaved changes.`,
              );
              setRefreshRequired(true);
            } finally {
              setBusy(false);
            }
          }}
        >
          {saveLabel}
        </Button>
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

/** A button that asks first, for actions that can't easily be undone. */
export function ConfirmButton({
  label,
  confirmLabel,
  description,
  onConfirm,
  variant = "outline",
  className,
}: {
  label: string;
  confirmLabel: string;
  /** What will happen, in the pop-up. */
  description: ReactNode;
  onConfirm: () => void;
  variant?: "outline" | "ghost";
  className?: string;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button type="button" variant={variant} className={cn("text-destructive hover:text-destructive", className)}>
          {label}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{label}?</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep it</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onConfirm}>
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** Small grey label + value pair, for read-only details. */
export function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-[13px] text-muted-foreground">{label}</dt>
      <dd className="text-[15px]">
        {/* ?? keeps a real 0 visible; empty text counts as not given */}
        {(children === "" ? null : children) ?? <span className="text-muted-foreground/70">Not given</span>}
      </dd>
    </div>
  );
}
