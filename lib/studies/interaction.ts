import type { Study } from "../simulator";
export const interaction: Study = {
  title: "Interruption recovery",
  outcome: "Reading time",
  unit: "min",
  driver: { name: "Interruptions", unit: "per session", min: 0, max: 20 },
  start: 6,
  factors: [
    { name: "Uninterrupted reading", unit: "min", min: 1, max: 60 },
    { name: "Resume delay", unit: "s", min: 0, max: 120 },
  ],
  conditions: [
    { name: "Immediate alerts", values: [15, 30] },
    { name: "Batched alerts", values: [16, 12] },
    { name: "Quiet mode", values: [17, 3] },
  ],
  formula: ["a", "x", "b", "*", 60, "/", "+"],
  assumption:
    "Each interruption adds a fixed delay. Reading times and delays are illustrative.",
  limit:
    "This estimates time only. Comprehension and preference require separate measures.",
};
