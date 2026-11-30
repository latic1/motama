import Link from "next/link";

export function Logo({ tone = "dark" }: { tone?: "dark" | "light" }) {
  return (
    <Link
      href="/"
      aria-label="Motama home"
      className={`flex h-10 items-center justify-center font-logo text-[30px] leading-none font-medium tracking-[0.06em] ${
        tone === "light" ? "text-white" : "text-black"
      }`}
    >
      MOTAMA
    </Link>
  );
}
