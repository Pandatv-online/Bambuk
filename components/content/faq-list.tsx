import type { FaqItem } from "@/data/homepage-faq";

export function FaqList({ items }: Readonly<{ items: readonly FaqItem[] }>) {
  return (
    <div className="faq-list">
      {items.map((item) => (
        <details className="faq-list__item" key={item.id}>
          <summary>{item.question}</summary>
          <p>{item.answer}</p>
        </details>
      ))}
    </div>
  );
}
