import type { Field } from "./fields";

// Public defaults only. Keep credentials and provider permissions out of this file.
export const framework: {
  name: string;
  field: Field;
  style: "pixel" | "minimal";
} = {
  name: "Fogg Atlas",
  field: "Human–Computer Interaction",
  style: "pixel",
};
