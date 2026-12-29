import { getPublishedInformationPageBySlug } from "./content";

export type FaqItem = Readonly<{
  id: string;
  question: string;
  answer: string;
}>;

export const faqPagePath = "/fi/tietoa-bambusta/ukk";

/** Every fact here is already published on the contact, quote or sample page. */
const serviceQuestions: readonly FaqItem[] = [
  {
    id: "palvelualue",
    question: "Missä palvelette?",
    answer:
      "Palvelemme asiakkaita Suomessa ja Virossa. Toimitus sovitaan tilauskohtaisesti.",
  },
  {
    id: "mallipala",
    question: "Voinko nähdä mallipalan ennen tilausta?",
    answer:
      "Kyllä. Voit pyytää mallipalan postitse, tai näytteitä voidaan esitellä erikseen sovittavalla kohdekäynnillä. Emme ota vastaan kävijöitä rekisteröidyssä osoitteessa.",
  },
  {
    id: "tarjous",
    question: "Miten saan hinnan ja tarjouksen?",
    answer:
      "Lähetä tarjouspyyntö lomakkeella tai soita. Voit pyytää tarjouksen tuotteista, asennuksesta tai molemmista. Hinta, ALV-käsittely ja toimitus vahvistetaan kirjallisessa tarjouksessa.",
  },
];

const homepageGuideQuestionIds = [
  "mita-bambulattia-on",
  "lattialammitys",
  "hoito",
] as const;

export function getGuideFaqItems(): readonly FaqItem[] {
  const page = getPublishedInformationPageBySlug("ukk");
  return (page?.sections ?? []).map((section) => ({
    id: section.id,
    question: section.title,
    answer: section.statements.map(({ text }) => text).join(" "),
  }));
}

export function getHomepageFaqItems(): readonly FaqItem[] {
  const guideItems = getGuideFaqItems();
  return [
    ...serviceQuestions,
    ...homepageGuideQuestionIds.flatMap((id) =>
      guideItems.filter((item) => item.id === id),
    ),
  ];
}
