// Fields change examples and review criteria. They never grant access to data or tools.
export const fields = [
  "Human–Computer Interaction",
  "Computer Science",
] as const;
export type Field = (typeof fields)[number];
export function fieldFor(value: unknown): Field {
  if (value === "Computer science") return fields[1];
  return fields.find((f) => f === value) ?? fields[0];
}
export const criteria: Record<Field, string> = {
  "Human–Computer Interaction":
    "Human–Computer Interaction. Identify the users, interface, setting and observed outcome. Separate usability, experience and measured performance.",
  "Computer Science":
    "Computer Science. Compare tasks, datasets, baselines, evaluation protocols and resource use. Distinguish replication from reported results.",
};
export const examples: Record<Field, string> = {
  "Human–Computer Interaction":
    "How do phone notifications affect reading comprehension?",
  "Computer Science":
    "How do retrieval methods compare on long-document search benchmarks?",
};
import { interaction } from "./studies/interaction";
import { computing } from "./studies/computing";
export const starters = {
  [fields[0]]: interaction,
  [fields[1]]: computing,
};
