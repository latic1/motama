import { getShopContent } from "../lib/content";
import { NextPages, PhotoStatement, PhotoStrip, StoryHero, TextWithImage } from "./story";
import { PageBanner } from "./sections";

export async function TheWeaversContent() {
  // From Admin → Content → Story pages; anything left empty is hidden.
  const { story } = (await getShopContent()).content;
  const facts = [
    { label: "Group", value: story.groupName },
    { label: "Where", value: story.groupLocation },
    { label: "Weavers", value: story.groupMembers },
    { label: "Working together since", value: story.groupSince },
  ].filter((f) => f.value);
  const commitments = story.commitments.filter((c) => c.title.trim() || c.body.trim());

  return (
    <>
      <PageBanner title="Meet the weavers" />
      <StoryHero
        image="female-weaver-2"
        title="The women behind the cloth"
        intro="Every Mottama piece starts with a women's weaving group in northern Ghana. Their hands, their looms and their skill make the cloth we design with."
      />

      {facts.length > 0 && (
        <section className="gutter w-full pt-12">
          <dl className="page-x grid grid-cols-2 gap-2 md:grid-cols-4">
            {facts.map((f) => (
              <div key={f.label} className="flex flex-col gap-1 rounded-[10px] bg-surface p-5">
                <dt className="text-xs tracking-[0.08em] text-muted uppercase">{f.label}</dt>
                <dd className="text-lg">{f.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <TextWithImage image="weaver-woman" eyebrow="A women's craft" title="Weaving in the north">
        <p>
          In southern Ghana, kente is traditionally woven by men. In the north it&apos;s
          different: women do much of the weaving, alongside spinning and dyeing, often
          fitting it around farming and family life.
        </p>
        <p>
          The skills are passed down through generations, from experienced weavers to
          younger women, one strip at a time.
        </p>
      </TextWithImage>

      {commitments.length > 0 && (
      <section className="gutter w-full py-12 md:py-20">
        <div className="page-x flex flex-col gap-10">
          <div className="flex flex-col gap-3">
            <p className="text-sm font-medium tracking-[0.12em] uppercase">How we work together</p>
            <h2 className="text-[32px] leading-[1.15] tracking-[-0.02em] md:text-[40px]">
              Our commitments
            </h2>
          </div>
          <ul className="grid gap-2 md:grid-cols-2">
            {commitments.map((c, i) => (
              <li key={i} className="flex flex-col gap-3 rounded-[10px] bg-surface p-6 md:p-8">
                <span className="text-sm text-muted">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="text-xl font-medium">{c.title}</h3>
                <p className="text-base leading-[1.6] text-black/75">{c.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
      )}

      <PhotoStrip
        title="At the loom"
        images={["tamale-weaving", "motama-weaving", "strip-weaving", "female-weaver-1", "thread-on-loom"]}
      />

      <PhotoStatement
        image="mud-thatch-compound"
        links={[
          { label: "Shop the collection", href: "/all-products" },
          { label: "How the cloth is made", href: "/the-cloth" },
        ]}
      >
        When you wear Mottama, you carry the work of the women who wove it.
      </PhotoStatement>

      <NextPages
        links={[
          { label: "Our story", href: "/about", image: "gambaga-escarpment-view" },
          { label: "The cloth", href: "/the-cloth", image: "fugu-worn" },
        ]}
      />
    </>
  );
}
