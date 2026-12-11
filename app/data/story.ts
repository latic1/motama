// Brand facts used on the Our story, The cloth and The weavers pages.
// Empty fields are hidden on the site, so fill them in as you confirm them.

export const brand = {
  name: "Mottama",
  nameOrigin: "Mɔtama",
  /** TODO: what Mɔtama means, e.g. "the weaver's cloth". Shown once filled in. */
  nameMeaning: "",
};

export const weavingGroup = {
  /** TODO: the group's name, e.g. "Tiyumtaba Women Weavers". */
  name: "",
  /** TODO: town or district and region, e.g. "Sagnarigu, Northern Region". */
  location: "",
  /** TODO: how many women weave with you. */
  members: "",
  /** TODO: year you started working together. */
  since: "",
};

/** TODO: replace with your own story, or leave empty to hide the founder section. */
export const founder = {
  name: "",
  role: "Founder & creative director",
  story: [] as string[],
};

// SAMPLE commitments: only keep the ones you can stand behind.
export const commitments = [
  {
    title: "Fair pay for every length",
    body: "Weavers set and are paid an agreed price for each length of cloth, before the garment is sold.",
  },
  {
    title: "Work that fits around life",
    body: "Weaving happens at home and in the group's workshop, on hours the women choose.",
  },
  {
    title: "Small batches",
    body: "We cut only the cloth that's been woven, so nothing is mass-produced and little is wasted.",
  },
  {
    title: "Passing the skill on",
    body: "Experienced weavers train younger women, keeping the craft alive in the next generation.",
  },
];
