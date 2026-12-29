import { homepageContent } from "@/data";
import {
  catalogCategories,
  getQuoteEligibleCatalogProducts,
} from "@/data/catalog";
import { getPublishedInformationPages } from "@/data/content";
import { getHomepageFaqItems } from "@/data/homepage-faq";
import {
  getCatalogCategoryPath,
  getCatalogProductPath,
} from "@/lib/catalog/query";
import type { CatalogProduct } from "@/lib/catalog/types";

import { getMetadataBase } from "./seo";
import { siteConfig } from "./site-config";
import { siteName } from "./structured-data";

const absolute = (path: string): string =>
  new URL(path, getMetadataBase()).toString();

const link = (label: string, path: string): string =>
  `[${label}](${absolute(path)})`;

const priceFormatter = new Intl.NumberFormat("fi-FI", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function introduction(): readonly string[] {
  const { company, contact } = siteConfig;
  return [
    `# ${siteName}`,
    "",
    `> ${homepageContent.metaDescription} Sivustoa ylläpitää ${company.displayName}, joka palvelee asiakkaita Suomessa ja Virossa.`,
    "",
    "## Yritys ja yhteydenotto",
    "",
    `- Yritys: ${company.legalName}, Virossa rekisteröity (rekisterikoodi ${company.businessId}, ALV-tunnus ${company.vatId})`,
    `- Puhelin: ${contact.phone} (${contact.hours})`,
    `- ${contact.visitWording}`,
    `- ${siteConfig.legal.deliveryTerms}`,
    `- ${link("Pyydä tarjous", "/fi/pyyda-tarjous")}`,
    `- ${link("Tilaa mallipala", "/fi/tilaa-mallipala")}`,
    `- ${link("Yhteystiedot", "/fi/yhteystiedot")}`,
    "",
  ];
}

function categoryLinks(parentId = "0", depth = 0): readonly string[] {
  return catalogCategories
    .filter((category) => category.parentId === parentId)
    .flatMap((category) => {
      const path = getCatalogCategoryPath(category.id);
      return path
        ? [
            `${"  ".repeat(depth)}- ${link(category.nameFi, path)}`,
            ...categoryLinks(category.id, depth + 1),
          ]
        : [];
    });
}

function productLine(product: CatalogProduct): readonly string[] {
  const path = getCatalogProductPath(product);
  if (!path || !product.nameFi) return [];
  const price =
    product.pricing.status === "published"
      ? `${priceFormatter.format(product.pricing.amount)} ${product.pricing.basis}`
      : "hinta tarjouksen mukaan";
  return [`- ${link(product.nameFi, path)}: ${price}`];
}

export function createLlmsText(): string {
  return [
    ...introduction(),
    "## Tuoteryhmät",
    "",
    `- ${link("Kaikki tuotteet", "/fi/tuotteet")}`,
    ...categoryLinks(),
    "",
    "## Oppaat",
    "",
    ...getPublishedInformationPages().map(
      (page) => `- ${link(page.title, page.path)}: ${page.metaDescription}`,
    ),
    "",
    "## Lisätietoa",
    "",
    `- ${link("Galleria", "/fi/galleria")}`,
    `- ${link("Tietosuoja", "/fi/tietosuoja")}`,
    `- ${link("Koko sisältö yhdessä tiedostossa", "/llms-full.txt")}`,
    "",
  ].join("\n");
}

export function createLlmsFullText(): string {
  const products = getQuoteEligibleCatalogProducts();
  return [
    ...introduction(),
    "## Usein kysyttyä",
    "",
    ...getHomepageFaqItems().flatMap(({ question, answer }) => [
      `### ${question}`,
      "",
      answer,
      "",
    ]),
    ...getPublishedInformationPages().flatMap((page) => [
      `## ${page.title}`,
      "",
      page.summary,
      "",
      `Lähde: ${absolute(page.path)}`,
      "",
      ...page.sections.flatMap((section) => [
        `### ${section.title}`,
        "",
        ...section.statements.flatMap(({ text, applicability }) => [
          text,
          "",
          `Soveltuvuus: ${applicability}`,
          "",
        ]),
      ]),
    ]),
    "## Tuotteet",
    "",
    "Hinnat on tarkistettu 12.9.2026. Hinta ja ALV-käsittely vahvistetaan kirjallisessa tarjouksessa.",
    "",
    ...catalogCategories.flatMap((category) => {
      const lines = products
        .filter(({ categoryId }) => categoryId === category.id)
        .flatMap(productLine);
      return lines.length ? [`### ${category.nameFi}`, "", ...lines, ""] : [];
    }),
  ].join("\n");
}
