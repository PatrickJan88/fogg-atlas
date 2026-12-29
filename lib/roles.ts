export const roles = {
  Director: "Plans your voyage and synthesizes evidence.",
  Librarian: "Compares papers and checks which claims they support.",
  Theorist: "Maps concepts and competing explanations.",
  Methodologist: "Checks how studies were designed and what they measured.",
  Critic: "Looks for missing evidence and challenges claims of originality.",
  Advocate: "Builds the strongest case for an idea.",
};
export type Role = keyof typeof roles;
