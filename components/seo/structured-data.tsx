import {
  createBreadcrumbJsonLd,
  serializeJsonLd,
  type BreadcrumbEntry,
  type JsonLd,
} from "@/lib/structured-data";

export function StructuredData({
  nodes,
}: Readonly<{ nodes: readonly JsonLd[] }>) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(nodes) }}
    />
  );
}

export function BreadcrumbStructuredData({
  trail,
}: Readonly<{ trail: readonly BreadcrumbEntry[] }>) {
  return <StructuredData nodes={[createBreadcrumbJsonLd(trail)]} />;
}
