"use client";
import { useLanguage } from "./Language";
import EmptyState from "./EmptyState";
export default function ErrorPage({ reset }: { reset: () => void }) {
  const { ui } = useLanguage();
  return (
    <EmptyState page title="Couldn’t load this page">
      <button className="pill" onClick={reset}>
        {ui("Try again")}
      </button>
      <a href="/">{ui("Back to Fogg Atlas")}</a>
    </EmptyState>
  );
}
