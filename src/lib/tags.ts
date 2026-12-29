export type TagTone = "warning" | "good" | "plain";

/** Tags the collector adds when the source left something unclear. */
const WARNINGS: Record<string, string> = {
  "check eligibility": "Eligibility unconfirmed",
  "check funding": "Funding unconfirmed",
};

const GOOD = ["open to nigeria", "worldwide", "computer science"];
const LOWERCASE = ["and", "countries", "of", "only", "the", "to"];

/** How a stored lowercase tag is worded and highlighted. */
export function describeTag(tag: string): { label: string; tone: TagTone } {
  if (Object.hasOwn(WARNINGS, tag)) return { label: WARNINGS[tag], tone: "warning" };

  const label = tag
    .split(" ")
    .map((word, index) => {
      if (word === "uk" || word === "usa") return word.toUpperCase();
      if (index > 0 && LOWERCASE.includes(word)) return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
  return { label, tone: GOOD.includes(tag) ? "good" : "plain" };
}
