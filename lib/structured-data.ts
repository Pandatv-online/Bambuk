import { companyRegistryRecord } from "@/data/company";
import type { FaqItem } from "@/data/homepage-faq";

import { getMetadataBase } from "./seo";
import { siteConfig } from "./site-config";

export type JsonLd = Readonly<Record<string, unknown>>;

export type BreadcrumbEntry = Readonly<{ label: string; href: string }>;

export const siteName = "Bambu — lattia ja terassi";

const absolute = (path: string): string =>
  new URL(path, getMetadataBase()).toString();

const organizationId = () => absolute("/#organization");
const websiteId = () => absolute("/#website");

// Only confirmed operator facts belong here. Manufacturer identity, reseller
// status, ratings and offers stay out until the owner supplies them (ADR 0003, 0008).
export function createOrganizationJsonLd(): JsonLd {
  const { company, contact } = siteConfig;
  return {
    "@type": "Organization",
    "@id": organizationId(),
    name: company.displayName,
    legalName: company.legalName,
    url: absolute("/fi"),
    logo: absolute("/icon-512.png"),
    telephone: contact.phoneHref?.replace("tel:", ""),
    vatID: company.vatId,
    identifier: {
      "@type": "PropertyValue",
      propertyID: "Rekisterikoodi",
      value: company.businessId,
    },
    address: {
      "@type": "PostalAddress",
      ...companyRegistryRecord.registeredAddressParts,
    },
    areaServed: company.servedMarkets.map((code) => ({
      "@type": "Country",
      name: code === "FI" ? "Suomi" : "Viro",
    })),
  };
}

export function createFaqJsonLd(
  items: readonly FaqItem[],
  path: string,
): JsonLd {
  return {
    "@type": "FAQPage",
    "@id": absolute(`${path}#faq`),
    inLanguage: "fi",
    mainEntity: items.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}

export function createBreadcrumbJsonLd(
  trail: readonly BreadcrumbEntry[],
): JsonLd {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [{ label: "Koti", href: "/fi" }, ...trail].map(
      ({ label, href }, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: label,
        item: absolute(href),
      }),
    ),
  };
}

export function createHomepageJsonLd(
  page: Readonly<{ title: string; description: string }>,
  faqItems: readonly FaqItem[],
): readonly JsonLd[] {
  return [
    createOrganizationJsonLd(),
    {
      "@type": "WebSite",
      "@id": websiteId(),
      name: siteName,
      alternateName: getMetadataBase().hostname,
      url: absolute("/fi"),
      inLanguage: "fi",
      publisher: { "@id": organizationId() },
    },
    {
      "@type": "WebPage",
      "@id": absolute("/fi#webpage"),
      url: absolute("/fi"),
      name: page.title,
      description: page.description,
      inLanguage: "fi",
      isPartOf: { "@id": websiteId() },
      about: { "@id": organizationId() },
    },
    createFaqJsonLd(faqItems, "/fi"),
  ];
}

export function serializeJsonLd(nodes: readonly JsonLd[]): string {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@graph": nodes,
  }).replace(/</g, "\\u003c");
}
