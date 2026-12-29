import { z } from "zod";
import { fields } from "./fields";
import { validateStudy } from "./simulator";
import { validDesign } from "./routes";
import { validSetup } from "./experiment";

const line = z.string().max(4000);
const vector = z.array(z.number()).length(3);
const time = z.iso.datetime();
const mobility = z.object({
  kind: z.literal("mobility"),
  at: time,
  decision: line,
  feedback: line,
  design: z
    .object({
      seed: z.number(),
      n: z.number(),
      counts: vector,
      rates: z.array(vector).length(3),
      weather: z.enum(["Clear", "Rain", "Fog", "Snow"]),
      pace: z.number(),
      recovery: z.number(),
      lead: z.array(vector).length(3),
      delay: vector,
      question: line,
      source: line,
    })
    .refine(validDesign),
});
const quick = z.object({
  kind: z.literal("quick"),
  at: time,
  choice: line,
  note: line,
  setup: z
    .object({
      question: line,
      source: line,
      metric: z.enum(["alerts", "time"]),
      mix: z.number(),
      options: z
        .array(z.object({ name: line, first: z.number(), second: z.number() }))
        .length(3),
    })
    .refine(validSetup),
});
const builder = z
  .object({
    kind: z.literal("builder"),
    parentTask: z.uuid().optional(),
    at: time,
    field: z.enum(fields),
    idea: line,
    source: line,
    feedback: line,
    x: z.number(),
    study: z.unknown().transform((value) => validateStudy(value)),
  })
  .refine((r) => r.x >= r.study.driver.min && r.x <= r.study.driver.max);
export const labInput = z.discriminatedUnion("kind", [
  mobility,
  quick,
  builder,
]);
export type LabInput = z.infer<typeof labInput>;
export type SavedLab = LabInput & {
  id: string;
  title: string;
  updated: number;
};
