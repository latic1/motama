"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useRef } from "react";
import { useShopCatalog } from "./ShopCatalog";
import { cartItemProblem, mainImage } from "../lib/catalog-types";
import { CloseIcon } from "./icons";
import { MAX_QTY, shop, useShop } from "./shop-store";
import { Price } from "./Price";
import { useFocusTrap } from "../lib/useFocusTrap";

export function CartDrawer() {
  const { panel, cart } = useShop();
  const { getProduct } = useShopCatalog();
  const dialogRef = useRef<HTMLElement>(null);
  useFocusTrap(dialogRef, panel === "cart", shop.panelOpener);

  // Items taken off the shop, sold out or in a removed size stay listed
  // (so they can be removed) but don't count towards the total.
  const lines = cart.flatMap((item) => {
    const product = getProduct(item.slug);
    return product && !cartItemProblem(product, item.size) ? [{ item, product }] : [];
  });
  const unavailable = cart.filter((item) => !lines.some((l) => l.item === item));
  const count = cart.reduce((n, item) => n + item.qty, 0);
  const subtotal: [number, number][] = lines.map((l) => [l.product.price, l.item.qty]);

  return (
    <AnimatePresence>
      {panel === "cart" && (
        <div key="cart" className="fixed inset-0 z-[60]">
          {/* Transparent click-away layer, as in the original */}
          <button
            type="button"
            tabIndex={-1}
            aria-label="Close cart"
            className="absolute inset-0 cursor-default"
            onClick={shop.closePanel}
          />
          <motion.aside
            ref={dialogRef}
            role="dialog"
            aria-modal
            aria-label="Your cart"
            className="absolute inset-y-0 right-0 flex w-full max-w-[500px] flex-col bg-white shadow-[-20px_0_40px_rgba(0,0,0,0.08)]"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", bounce: 0, duration: 0.4 }}
            onKeyDown={(e) => e.key === "Escape" && shop.closePanel()}
          >
            <header className="flex items-center justify-between px-6 pt-6 pb-4">
              <div className="flex items-center gap-4">
                <h2 className="text-2xl leading-[1.2] font-bold">Your Cart</h2>
                <span className="rounded-full bg-black/[0.06] px-2.5 py-1 text-base leading-[1.4] font-bold">
                  {count}
                </span>
              </div>
              <button
                type="button"
                data-autofocus
                aria-label="Close cart"
                onClick={shop.closePanel}
                className="flex size-10 cursor-pointer items-center justify-center rounded-[2px] bg-[#f3f3f3]"
              >
                <CloseIcon className="size-3" />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto px-6">
              {cart.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
                  <p className="text-base text-muted">Your cart is empty.</p>
                  <Link
                    href="/all-products"
                    onClick={shop.closePanel}
                    className="rounded-[2px] px-6 py-2 text-base leading-[1.6] tracking-[-0.02em] ring-1 ring-black ring-inset"
                  >
                    Shop all products
                  </Link>
                </div>
              ) : (
                <ul className="flex flex-col divide-y divide-surface">
                  {lines.map(({ item, product }) => (
                    <li
                      key={`${item.slug}-${item.color ?? ""}-${item.size}-${item.note ?? ""}`}
                      className="flex gap-4 py-4"
                    >
                      <Link
                        href={`/products/${product.slug}`}
                        onClick={shop.closePanel}
                        tabIndex={-1}
                        aria-hidden
                        className="relative h-[100px] w-20 shrink-0 overflow-hidden rounded-[2px]"
                      >
                        <Image
                          src={mainImage(product)}
                          alt=""
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      </Link>
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <div className="flex justify-between gap-3">
                          <Link
                            href={`/products/${product.slug}`}
                            onClick={shop.closePanel}
                            className="text-sm leading-[1.4] font-medium"
                          >
                            {product.name}
                          </Link>
                          <span className="text-sm font-semibold text-sale">
                            <Price amount={product.price} qty={item.qty} />
                          </span>
                        </div>
                        <p className="text-xs text-muted">
                          {item.color ? `${item.color} · ${item.size}` : `Size ${item.size}`}
                        </p>
                        {item.note && (
                          <p className="text-xs text-muted italic">Note: {item.note}</p>
                        )}
                        <div className="mt-auto flex items-center justify-between">
                          <div className="flex h-8 items-center rounded-[2px] ring-[0.8px] ring-black ring-inset">
                            <button
                              type="button"
                              aria-label="Decrease quantity"
                              onClick={() => shop.setQty(item, item.qty - 1)}
                              className="size-8 cursor-pointer text-base"
                            >
                              −
                            </button>
                            <span className="w-8 text-center text-sm">{item.qty}</span>
                            <button
                              type="button"
                              aria-label="Increase quantity"
                              disabled={item.qty >= MAX_QTY}
                              onClick={() => shop.setQty(item, item.qty + 1)}
                              className="size-8 cursor-pointer text-base disabled:cursor-default disabled:text-muted"
                            >
                              +
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => shop.remove(item)}
                            className="cursor-pointer text-xs text-muted underline"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                  {unavailable.map((item) => {
                    const product = getProduct(item.slug);
                    return (
                      <li
                        key={`gone-${item.slug}-${item.color ?? ""}-${item.size}-${item.note ?? ""}`}
                        className="flex gap-4 py-4"
                      >
                        <div className="relative h-[100px] w-20 shrink-0 overflow-hidden rounded-[2px] bg-surface">
                          {product && (
                            <Image src={mainImage(product)} alt="" fill sizes="80px" className="object-cover opacity-50" />
                          )}
                        </div>
                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                          <p className="text-sm leading-[1.4] font-medium text-muted">
                            {product?.name ?? "Item no longer available"}
                          </p>
                          <p className="text-xs text-muted">
                            {item.color ? `${item.color} · ${item.size}` : `Size ${item.size}`}
                          </p>
                          <p className="text-xs text-sale">
                            {cartItemProblem(product, item.size)} · not included in your total
                          </p>
                          <button
                            type="button"
                            onClick={() => shop.remove(item)}
                            className="mt-auto cursor-pointer self-end text-xs text-muted underline"
                          >
                            Remove
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <footer className="flex flex-col gap-6 px-6 pt-6 pb-6">
              <div className="flex items-center justify-between">
                <span className="text-lg leading-[1.2] font-semibold">Subtotal</span>
                <span className="text-base font-bold"><Price items={subtotal} /></span>
              </div>
              {lines.length > 0 ? (
                <Link
                  href="/checkout"
                  onClick={shop.closePanel}
                  className="flex h-10 items-center justify-center rounded-[2px] bg-black text-sm font-medium text-white transition-opacity hover:opacity-85"
                >
                  Checkout
                </Link>
              ) : (
                <button
                  type="button"
                  disabled
                  className="h-10 rounded-[2px] bg-black text-sm font-medium text-white opacity-40"
                >
                  Checkout
                </button>
              )}
            </footer>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
