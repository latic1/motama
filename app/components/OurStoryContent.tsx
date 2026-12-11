import Link from "next/link";
import { getShopContent } from "../lib/content";
import { paragraphs } from "../lib/content-types";
import { NextPages, PhotoStrip, StoryHero, TextWithImage } from "./story";
import { PageBanner } from "./sections";

export async function OurStoryContent() {
  // From Admin → Content → Story pages; anything left empty is hidden.
  const { story } = (await getShopContent()).content;
  const groupPlace = story.groupLocation ? ` in ${story.groupLocation}` : " in northern Ghana";
  const founderStory = paragraphs(story.founderStory);

  return (
    <>
      <PageBanner title="Our story" />
      <StoryHero
        image="tongo-hills"
        title="Woven in the north of Ghana"
        intro="Mottama makes clothes from cloth handwoven by women in northern Ghana, carrying a centuries-old craft into pieces made for today."
      />

      <section className="gutter w-full py-16 md:py-24">
        <div className="page-x flex flex-col items-center gap-6 text-center">
          <p className="text-sm font-medium tracking-[0.12em] uppercase">Our name</p>
          <p className="max-w-[820px] text-[28px] leading-[1.3] tracking-[-0.02em] md:text-[36px]">
            Mottama takes its name from{" "}
            <span className="font-logo text-[1.15em] italic">{story.nameOrigin || "Mɔtama"}</span>, a word
            from the north of Ghana, where every length of our cloth is woven.
            {story.nameMeaning && <> It means {story.nameMeaning}.</>}
          </p>
        </div>
      </section>

      <TextWithImage image="strip-weaving" eyebrow="The cloth" title="A cloth with a long history">
        <p>
          For generations, weavers across northern Ghana, in places like Daboya, Tamale and
          Yendi, have made a handwoven cotton cloth best known as the fabric of the fugu, or
          batakari, smock.
        </p>
        <p>
          The cotton is spun into thread, dyed and woven on hand looms into long, narrow
          strips. Those strips are then sewn together edge to edge to make the cloth. It is
          slow, careful work, and no two lengths are ever quite the same.
        </p>
        <p>
          Today the fugu is having a revival across Ghana. We want to take the cloth further:
          into dresses, jackets, skirts and tops you can wear anywhere.
        </p>
        <Link href="/the-cloth" className="self-start text-black underline underline-offset-4">
          How our cloth is made
        </Link>
      </TextWithImage>

      <TextWithImage
        image="female-weaver-2"
        eyebrow="The weavers"
        title="Made with a women's weaving group"
        reverse
      >
        <p>
          In the north, weaving is largely women&apos;s work. Every Mottama piece begins on the
          looms of {story.groupName || "a women's weaving group"}
          {groupPlace}, who weave the cloth for us to design and tailor.
        </p>
        <p>
          Working closely with the women who make our cloth is at the heart of Mottama. Their
          skill sets our standard, and every piece you buy supports their craft.
        </p>
        <Link href="/the-weavers" className="self-start text-black underline underline-offset-4">
          Meet the weavers
        </Link>
      </TextWithImage>

      <PhotoStrip
        title="The land that shapes us"
        intro="From the Gambaga Escarpment and the Tongo Hills to the elephants of Mole National Park and the crocodiles of Paga, the north's colours and textures run through everything we make."
        images={[
          "gambaga-escarpment-view",
          "mole-elephants",
          "paga-crocodile",
          "larabanga-mosque",
          "baobab-bongo",
        ]}
      />

      {story.founderName && founderStory.length > 0 && (
        <section className="gutter w-full py-12 md:py-20">
          <div className="page-x flex max-w-[760px] flex-col gap-5 text-base leading-[1.7] text-black/75">
            <p className="text-sm font-medium tracking-[0.12em] text-black uppercase">
              Meet the founder
            </p>
            <h2 className="text-[32px] leading-[1.15] text-black md:text-[40px]">{story.founderName}</h2>
            {story.founderRole && <p className="text-sm text-muted">{story.founderRole}</p>}
            {founderStory.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </section>
      )}

      <NextPages
        links={[
          { label: "The cloth", href: "/the-cloth", image: "fugu-worn" },
          { label: "Meet the weavers", href: "/the-weavers", image: "weaver-woman" },
        ]}
      />
    </>
  );
}
