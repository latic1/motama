import credits from "./photo-credits.json";

// Placeholder photos of northern Ghana from Wikimedia Commons, used until our
// own shoot. Credits for each are listed on /photo-credits.
export type PhotoKey =
  | "tongo-hills"
  | "tongo-hills-panorama"
  | "tongo-hills-green"
  | "gambaga-escarpment-view"
  | "gambaga-escarpment"
  | "mole-harmattan"
  | "savanna"
  | "baobab-bongo"
  | "paga-crocodile"
  | "paga-pond"
  | "mole-elephants"
  | "mole-elephant"
  | "mole-baboons"
  | "mole-kob"
  | "mole-warthog"
  | "larabanga-mosque"
  | "mud-thatch-compound"
  | "nalerigu-wall"
  | "weaver-woman"
  | "tamale-weaving"
  | "female-weaver-1"
  | "female-weaver-2"
  | "strip-weaving"
  | "thread-on-loom"
  | "motama-weaving"
  | "smock-making"
  | "fugu-worn";

export type Photo = { src: string; alt: string; place: string };

// Alt text and a short caption (where it was taken) for each photo.
const meta: Record<PhotoKey, Omit<Photo, "src">> = {
  "tongo-hills": { alt: "Rolling hills and valleys of the Tongo Hills", place: "Tongo Hills, Upper East" },
  "tongo-hills-panorama": { alt: "Rocky ridge of the Tongo Hills", place: "Tongo Hills, Upper East" },
  "tongo-hills-green": { alt: "Green slopes of the Tongo Hills in the rainy season", place: "Tongo Hills, Upper East" },
  "gambaga-escarpment-view": { alt: "Wide view over the savanna from the Gambaga Escarpment", place: "Gambaga Escarpment, North East" },
  "gambaga-escarpment": { alt: "Forested cliffs of the Gambaga Escarpment", place: "Gambaga Escarpment, North East" },
  "mole-harmattan": { alt: "Dry savanna in Mole National Park during harmattan", place: "Mole National Park, Savannah Region" },
  savanna: { alt: "Elephants grazing in green savanna", place: "Northern Region" },
  "baobab-bongo": { alt: "A giant baobab tree among rocks", place: "Bongo, Upper East" },
  "paga-crocodile": { alt: "A crocodile walking out of the water at Paga crocodile pond", place: "Paga, Upper East" },
  "paga-pond": { alt: "Paga crocodile pond with crocodiles resting on the shore", place: "Paga, Upper East" },
  "mole-elephants": { alt: "Three elephants bathing in a waterhole", place: "Mole National Park" },
  "mole-elephant": { alt: "An African elephant walking through tall grass", place: "Mole National Park" },
  "mole-baboons": { alt: "A baboon holding her baby", place: "Mole National Park" },
  "mole-kob": { alt: "A kob antelope standing among trees", place: "Mole National Park" },
  "mole-warthog": { alt: "A warthog on red earth", place: "Mole National Park" },
  "larabanga-mosque": { alt: "The whitewashed mud walls of Larabanga Mosque", place: "Larabanga, Savannah Region" },
  "mud-thatch-compound": { alt: "Round mud houses with thatched roofs forming a family compound", place: "Northern Ghana" },
  "nalerigu-wall": { alt: "The old Nalerigu defence wall", place: "Nalerigu, North East" },
  "weaver-woman": { alt: "A woman weaving cloth on a hand loom", place: "Northern Ghana" },
  "tamale-weaving": { alt: "Weaving cloth for a smock on a hand loom", place: "Tamale, Northern Region" },
  "female-weaver-1": { alt: "A woman weaving batakari cloth on a broad loom", place: "Northern Ghana" },
  "female-weaver-2": { alt: "Women weaving batakari cloth under a tree", place: "Northern Ghana" },
  "strip-weaving": { alt: "A narrow strip of striped cloth on a hand loom", place: "Northern Ghana" },
  "thread-on-loom": { alt: "Yellow threads stretched out ready for the loom", place: "Ghana" },
  "motama-weaving": { alt: "A weaver working at a hand loom", place: "Northern Ghana" },
  "smock-making": { alt: "Smock cloth being sewn by hand", place: "Tamale, Northern Region" },
  "fugu-worn": { alt: "A black and white striped fugu smock", place: "Northern Ghana" },
};

export const photo = (key: PhotoKey): Photo => ({
  src: `/images/placeholder/${key}.jpg`,
  ...meta[key],
});

export type PhotoCredit = (typeof credits)[number];
export const photoCredits: PhotoCredit[] = credits;
