"use client";

import { HeartFillIcon, HeartIcon } from "./icons";
import { shop, useShop } from "./shop-store";

export function FavouriteButton({
  slug,
  name,
  className = "",
  iconClassName = "size-5",
}: {
  slug: string;
  name: string;
  className?: string;
  iconClassName?: string;
}) {
  const { favourites } = useShop();
  const on = favourites.includes(slug);
  const Icon = on ? HeartFillIcon : HeartIcon;

  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? `Remove ${name} from favourites` : `Add ${name} to favourites`}
      onClick={() => shop.toggleFavourite(slug)}
      className={`flex cursor-pointer items-center justify-center ${className}`}
    >
      <Icon className={`${iconClassName} ${on ? "text-sale" : ""}`} />
    </button>
  );
}
