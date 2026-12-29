import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { InformationArticle } from "@/components/content";
import { StructuredData } from "@/components/seo";
import {
  getPublishedInformationPageBySlug,
  getPublishedInformationPages,
} from "@/data/content";
import { faqPagePath, getGuideFaqItems } from "@/data/homepage-faq";
import { createPageMetadata } from "@/lib/seo";
import {
  createBreadcrumbJsonLd,
  createFaqJsonLd,
} from "@/lib/structured-data";

type InformationPageProps = Readonly<{
  params: Promise<{ slug: string }>;
}>;

export const dynamicParams = false;

export function generateStaticParams() {
  return getPublishedInformationPages().map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: InformationPageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = getPublishedInformationPageBySlug(slug);

  if (!page) notFound();

  return createPageMetadata({
    title: page.title,
    description: page.metaDescription,
    path: page.path,
    indexable: true,
  });
}

export default async function InformationPage({ params }: InformationPageProps) {
  const { slug } = await params;
  const page = getPublishedInformationPageBySlug(slug);

  if (!page) notFound();

  return (
    <>
      <StructuredData
        nodes={[
          createBreadcrumbJsonLd([
            { label: "Tietoa bambusta", href: "/fi/tietoa-bambusta" },
            { label: page.title, href: page.path },
          ]),
          ...(page.path === faqPagePath
            ? [createFaqJsonLd(getGuideFaqItems(), page.path)]
            : []),
        ]}
      />
      <InformationArticle
        page={page}
        relatedPages={getPublishedInformationPages().filter(
          (candidate) => candidate.slug !== page.slug,
        )}
      />
    </>
  );
}
