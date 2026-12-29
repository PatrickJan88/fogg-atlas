import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { localMode, accountPreview, identityFor } from "../../lib/access";
import Desk from "./Desk";
export default async function Page() {
  if (localMode && !accountPreview) redirect("/");
  const user = await identityFor(await headers());
  if (!user || user.id === "local") redirect("/login");
  return <Desk user={user} />;
}
