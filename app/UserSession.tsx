"use client";
import { useEffect } from "react";
export function SessionWatch() {
  useEffect(() => {
    function reload() {
      location.reload();
    }
    function check(event: PageTransitionEvent) {
      if (event.persisted) reload();
    }
    const channel = new BroadcastChannel("fogg-session");
    channel.onmessage = reload;
    window.addEventListener("pageshow", check);
    return () => {
      channel.close();
      window.removeEventListener("pageshow", check);
    };
  }, []);
  return null;
}
export function changeSession(url: string) {
  const channel = new BroadcastChannel("fogg-session");
  channel.postMessage("refresh");
  channel.close();
  location.replace(url);
}
export async function accountRequest(path: string, payload: object) {
  const response = await fetch("/api/auth/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    cache: "no-store",
  });
  if (!response.ok) {
    if (response.status === 429)
      throw Error("Too many attempts. Try again in a minute.");
    if (path === "sign-in/email")
      throw Error("Check your email, password and any verification link.");
    if (path === "sign-up/email")
      throw Error(
        "Couldn’t create the account. Check your details or try signing in.",
      );
    throw Error("Request failed. Try again.");
  }
  return response.json();
}
