import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { identityFor } from "../lib/access";
import LocalWorkspace from "./LocalWorkspace";

export default async function Home() {
  const user = await identityFor(await headers());
  if (!user) redirect("/login");
  if (user.id !== "local") redirect("/account");
  return <LocalWorkspace />;
}
