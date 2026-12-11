// Sample copy for the store's info pages. Replace it with your real policies
// before going live: the figures here (free shipping over $50, 60-day returns,
// 3-day delivery, FIRST50) are the ones already used elsewhere on the site.

import { CONTACT_EMAIL } from "./contact";

export type InfoSection = {
  heading: string;
  paragraphs?: string[];
  list?: string[];
};

export type InfoPage = {
  slug: string;
  title: string;
  intro: string;
  sections: InfoSection[];
};

export const infoPages = [
  {
    slug: "shipping",
    title: "Shipping",
    intro:
      "We ship every order with care and keep you updated from checkout to your door.",
    sections: [
      {
        heading: "Delivery times",
        paragraphs: [
          "Orders placed before 2pm on a working day are packed the same day. Standard delivery arrives within 3 working days; express delivery arrives the next working day.",
        ],
      },
      {
        heading: "Shipping costs",
        list: [
          "Standard delivery: free on orders over $50, otherwise $5.",
          "Express delivery: $12.",
          "Your first order ships free with code FIRST50.",
        ],
      },
      {
        heading: "Tracking your order",
        paragraphs: [
          "As soon as your parcel leaves us, we email you a tracking link. You can also see the status of every order in your account.",
        ],
      },
    ],
  },
  {
    slug: "returns",
    title: "Returns",
    intro:
      "Not quite right? You have 60 days to send it back, and returns are free for Mottama Members.",
    sections: [
      {
        heading: "What you can return",
        list: [
          "Items returned within 60 days of delivery.",
          "Unworn and unwashed, with the original tags attached.",
          "Underwear, swimwear and earrings can only be returned if the hygiene seal is intact.",
        ],
      },
      {
        heading: "How to return",
        list: [
          "Go to My account and choose the order you want to return.",
          "Select the items and print the prepaid label.",
          "Pack the items, attach the label and drop the parcel at any collection point.",
        ],
      },
      {
        heading: "Refunds",
        paragraphs: [
          "Once your return reaches us, we check it within 3 working days and refund you to the original payment method. Your bank may take another few days to show it.",
        ],
      },
    ],
  },
  {
    slug: "order-cancellation",
    title: "Order cancellation",
    intro: "Changed your mind? You can cancel an order until it leaves our warehouse.",
    sections: [
      {
        heading: "Before your order ships",
        paragraphs: [
          "Open the order in My account and choose Cancel order. If the button is there, the order hasn't been packed yet and you'll be refunded in full straight away.",
        ],
      },
      {
        heading: "After your order ships",
        paragraphs: [
          "Once the order is on its way it can't be cancelled, but you can return it for free within 60 days of delivery. See Returns for how.",
        ],
      },
      {
        heading: "Cancelling part of an order",
        paragraphs: [
          "To cancel only some items, contact us as soon as possible and we'll do our best to remove them before your parcel is packed.",
        ],
      },
    ],
  },
  {
    slug: "payment-options",
    title: "Payment options",
    intro: "Pay the way that suits you. Every payment is encrypted and processed securely.",
    sections: [
      {
        heading: "We accept",
        list: [
          "Visa, Mastercard and American Express",
          "PayPal",
          "Apple Pay and Amazon Pay",
          "Gift cards and store credit",
        ],
      },
      {
        heading: "When you're charged",
        paragraphs: [
          "We take payment when you place your order. If an item turns out to be unavailable, we refund that item right away.",
        ],
      },
      {
        heading: "Discount codes",
        paragraphs: [
          "Enter your code at checkout. Only one code can be used per order, and codes can't be exchanged for cash.",
        ],
      },
    ],
  },
  {
    slug: "contact",
    title: "Contact",
    intro:
      "Questions about an order, sizing or anything else? Send us a message and we'll reply within one working day.",
    sections: [
      {
        heading: "Customer service",
        list: [`Email: ${CONTACT_EMAIL}`, "Monday to Friday, 9:00 to 17:00"],
      },
      {
        heading: "Before you write",
        paragraphs: [
          "Have your order number ready if your question is about an order. You can find it in your confirmation email and in My account.",
        ],
      },
    ],
  },
  {
    slug: "privacy-policy",
    title: "Privacy policy",
    intro:
      "This sample policy explains what information Mottama collects and how it's used. Replace it with your own policy before you start selling.",
    sections: [
      {
        heading: "What we collect",
        list: [
          "Details you give us, such as your name, email and delivery address when you order.",
          "Your cart, favourites and recently viewed items, which are stored in your own browser.",
        ],
      },
      {
        heading: "How we use it",
        paragraphs: [
          "We use your details only to process orders, deliver them and answer your questions. We never sell your information.",
        ],
      },
      {
        heading: "Your choices",
        paragraphs: [
          "You can ask us to see, correct or delete the information we hold about you at any time by contacting us.",
        ],
      },
    ],
  },
  {
    slug: "terms-of-service",
    title: "Terms of service",
    intro:
      "These sample terms describe the rules for using the Mottama store. Replace them with your own terms before you start selling.",
    sections: [
      {
        heading: "Orders",
        paragraphs: [
          "Placing an order is an offer to buy. The contract is complete when we email you to confirm your order has shipped.",
        ],
      },
      {
        heading: "Prices",
        paragraphs: [
          "Prices are shown in US dollars and include any applicable taxes. If we make a pricing mistake, we'll contact you before your order ships.",
        ],
      },
      {
        heading: "Returns and refunds",
        paragraphs: [
          "Our Returns page explains how to return an item and when you'll be refunded.",
        ],
      },
    ],
  },
] satisfies InfoPage[];

export type InfoSlug = (typeof infoPages)[number]["slug"];

export const getInfoPage = (slug: InfoSlug) =>
  infoPages.find((p) => p.slug === slug)!;
