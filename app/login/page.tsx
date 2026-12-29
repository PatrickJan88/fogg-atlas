import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  localMode,
  accountPreview,
  identityFor,
  originFor,
} from "../../lib/access";
import { methods } from "../../lib/auth";
import Login from "./Login";
export default async function Page() {
  if (localMode && !accountPreview) redirect("/");
  const h = await headers();
  const user = await identityFor(h);
  if (user && user.id !== "local") redirect("/account");
  if (!originFor(h))
    return (
      <main className="empty">
        <h1>Sign-in unavailable</h1>
        <p>This address is not configured for Fogg Atlas.</p>
      </main>
    );
  return <Login methods={methods} />;
}
