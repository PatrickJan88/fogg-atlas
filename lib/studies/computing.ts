import type { Study } from "../simulator";
export const computing: Study = {
  title: "Search latency",
  outcome: "Total latency",
  unit: "ms",
  driver: { name: "Requests", unit: "per batch", min: 1, max: 101 },
  start: 41,
  factors: [
    { name: "Setup", unit: "ms", min: 0, max: 500 },
    { name: "Per request", unit: "ms/request", min: 0, max: 25 },
  ],
  conditions: [
    { name: "Direct search", values: [10, 8] },
    { name: "Index", values: [100, 3] },
    { name: "Warm cache", values: [200, 1] },
  ],
  formula: ["a", "x", "b", "*", "+"],
  assumption:
    "Requests run sequentially after one setup step. Durations are examples.",
  limit:
    "Run a real benchmark to measure concurrency, cache misses and tail latency.",
};
