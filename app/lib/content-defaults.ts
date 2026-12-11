// What the shop shows until the owner saves their own wording in the admin:
// the copy in app/data, which the site used before content was editable.

import { CONTACT_EMAIL, SOCIAL_LINKS } from "../data/contact";
import { infoPages } from "../data/info-pages";
import { measuringTips, menMeasuringTips, menSizeChart, sizeChart, type SizeRow } from "../data/size-chart";
import { brand, commitments, founder, weavingGroup } from "../data/story";
import type { ChartRow, SiteContent } from "./content-types";

const rows = (list: SizeRow[]): ChartRow[] =>
  list.map((r) => ({ label: r.label, uk: r.uk, us: r.us, bust: r.bust[0], waist: r.waist[0], hips: r.hips[0] }));

/** Shown as "last changed" for policies nobody has edited yet. */
const SAMPLE_DATE = "2026-11-20T09:00:00Z";

export function defaultContent(): SiteContent {
  return {
    policies: infoPages.map((p) => ({
      slug: p.slug,
      title: p.title,
      intro: p.intro,
      sections: p.sections.map((s) => ({
        heading: s.heading,
        paragraphs: "paragraphs" in s ? [...(s.paragraphs ?? [])] : [],
        list: "list" in s ? [...(s.list ?? [])] : [],
      })),
      updatedAt: SAMPLE_DATE,
    })),
    sizeCharts: {
      women: { rows: rows(sizeChart), tips: measuringTips.map((t) => ({ ...t })) },
      men: { rows: rows(menSizeChart), tips: menMeasuringTips.map((t) => ({ ...t })) },
    },
    home: {
      heroImage: "/images/hero-striped-woven.webp",
      heroAlt: "Three women in striped handwoven outfits standing on rocks in a desert at sunset",
      sections: [
        { id: "hero", label: "Large photo", visible: true },
        { id: "products", label: "Products", visible: true },
        { id: "collections", label: "Our collections", visible: true },
        { id: "new", label: "New collection", visible: true },
        { id: "perks", label: "Perks (delivery, returns…)", visible: true },
      ],
      newCollectionLabel: "SOON",
      perks: [
        { title: "Ship It Free", body: "Free delivery on all qualifying orders, straight to your door." },
        { title: "Money-Back Guarantee", body: "Return your item for a full refund if it doesn’t meet your expectations." },
        { title: "24/7 Customer Support", body: "Our team is available 24/7 to address your inquiries." },
        { title: "Safe Checkout", body: "Your payment details are always protected with advanced security." },
      ],
    },
    story: {
      nameOrigin: brand.nameOrigin,
      nameMeaning: brand.nameMeaning,
      groupName: weavingGroup.name,
      groupLocation: weavingGroup.location,
      groupMembers: weavingGroup.members,
      groupSince: weavingGroup.since,
      founderName: founder.name,
      founderRole: founder.role,
      founderStory: founder.story.join("\n\n"),
      commitments: commitments.map((c) => ({ ...c })),
    },
    site: {
      email: CONTACT_EMAIL,
      phone: "",
      whatsapp: "",
      announcement: { on: false, text: "" },
      socials: { ...SOCIAL_LINKS },
    },
  };
}
