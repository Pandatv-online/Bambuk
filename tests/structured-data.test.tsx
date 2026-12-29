import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import FinnishHomepage from "@/app/fi/page";
import InformationPage from "@/app/fi/tietoa-bambusta/[slug]/page";
import FinnishCatalogCatchAllPage from "@/app/fi/tuotteet/[...segments]/page";
import { GET as getLlms } from "@/app/llms.txt/route";
import { GET as getLlmsFull } from "@/app/llms-full.txt/route";
import { getCatalogRouteParams } from "@/components/catalog/product";
import {
  catalogProducts,
  getQuoteEligibleCatalogProducts,
} from "@/data/catalog";
import { getPublishedInformationPages } from "@/data/content";
import { companyRegistryRecord } from "@/data/company";
import { serializeJsonLd } from "@/lib/structured-data";

type Node = Readonly<Record<string, unknown>> & Readonly<{ "@type": string }>;
type Question = Readonly<{ name: string; acceptedAnswer: { text: string } }>;

const graph = (html: string): readonly Node[] =>
  [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gsu)]
    .flatMap((match) => (JSON.parse(match[1] ?? "") as { "@graph": Node[] })["@graph"]);

const visible = (html: string): string =>
  html
    .replace(/<script.*?<\/script>/gsu, " ")
    .replace(/<[^>]*>/gu, " ")
    .replaceAll("&#x27;", "'")
    .replaceAll("&quot;", '"')
    .replaceAll("&amp;", "&");

const expectVisibleFaq = (html: string): number => {
  const faq = graph(html).filter((node) => node["@type"] === "FAQPage");
  expect(faq).toHaveLength(1);
  const questions = faq[0]?.mainEntity as readonly Question[];
  for (const { name, acceptedAnswer } of questions) {
    expect(visible(html)).toContain(name);
    expect(visible(html)).toContain(acceptedAnswer.text);
  }
  return questions.length;
};

describe("structured data", () => {
  it("describes the operator with confirmed facts only", () => {
    const nodes = graph(renderToStaticMarkup(<FinnishHomepage />));
    const organization = nodes.find((node) => node["@type"] === "Organization");

    expect(organization).toMatchObject({
      name: "Osaühing IKB",
      telephone: "+358505080808",
      vatID: "EE100414305",
      address: { addressCountry: "EE" },
    });
    const { streetAddress, postalCode, addressLocality } =
      companyRegistryRecord.registeredAddressParts;
    expect(companyRegistryRecord.registeredAddress).toBe(
      `${streetAddress}, ${postalCode} ${addressLocality} linn`,
    );
    expect(organization).not.toHaveProperty("email");
    expect(organization).not.toHaveProperty("brand");
  });

  it("keeps every marked-up question and answer visible on its page", async () => {
    expect(expectVisibleFaq(renderToStaticMarkup(<FinnishHomepage />))).toBe(6);
    expect(
      expectVisibleFaq(
        renderToStaticMarkup(
          await InformationPage({ params: Promise.resolve({ slug: "ukk" }) }),
        ),
      ),
    ).toBe(6);
  });

  it("publishes breadcrumbs but no offers, ratings or reviews in the catalog", async () => {
    const params = getCatalogRouteParams();
    for (const { segments } of [params[0]!, params.at(-1)!]) {
      const html = renderToStaticMarkup(
        await FinnishCatalogCatchAllPage({
          params: Promise.resolve({ segments: [...segments] }),
        }),
      );
      const nodes = graph(html);
      expect(nodes.map((node) => node["@type"])).toEqual(["BreadcrumbList"]);
      const items = nodes[0]?.itemListElement as readonly { item: string }[];
      expect(items.at(-1)?.item).toBe(
        `http://localhost:3000/fi/tuotteet/${segments.join("/")}`,
      );
      expect(html).not.toMatch(/"@type":"(?:Offer|AggregateRating|Review)"/u);
    }
  });

  it("escapes markup inside JSON-LD", () => {
    expect(serializeJsonLd([{ name: "</script>" }])).not.toContain("<");
  });
});

describe("text files for AI assistants", () => {
  it("serves a short index and the full published content as plain text", async () => {
    const short = await getLlms();
    const full = await getLlmsFull();
    expect(short.headers.get("Content-Type")).toBe("text/plain; charset=utf-8");
    expect(full.headers.get("Content-Type")).toBe("text/plain; charset=utf-8");

    const shortText = await short.text();
    const fullText = await full.text();
    for (const { path } of getPublishedInformationPages()) {
      expect(shortText).toContain(`http://localhost:3000${path})`);
      expect(fullText).toContain(`http://localhost:3000${path}\n`);
    }
    expect(fullText.match(/^- \[.+\]\(.+\/fi\/tuotteet\/.+\): .+$/gmu)).toHaveLength(
      getQuoteEligibleCatalogProducts().length,
    );
    for (const product of catalogProducts) {
      if (product.status === "notReady" && product.slugFi) {
        expect(fullText).not.toContain(`/${product.slugFi})`);
      }
    }
    for (const text of [shortText, fullText]) {
      expect(text).not.toMatch(
        /bambukogrindys|Lietuva|jälleenmyyjä|jakelija|undefined|null/iu,
      );
    }
  });
});
