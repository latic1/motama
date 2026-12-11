import Link from "next/link";

export function Logo({ tone = "dark" }: { tone?: "dark" | "light" }) {
  return (
    <Link
      href="/"
      aria-label="Mottama home"
      className={`flex h-10 items-center justify-center font-logo text-[26px] leading-none md:text-[30px] font-medium tracking-[0.06em] ${
        tone === "light" ? "text-white" : "text-black"
      }`}
    >
      MOTTAMA
    </Link>
  );
}
