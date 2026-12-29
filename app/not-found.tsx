"use client";
import { useLanguage } from "./Language";
import EmptyState from "./EmptyState";
export default function Missing() {
  const { ui } = useLanguage();
  return (
    <EmptyState page title="Page not found">
      <a className="pill" href="/">
        {ui("Back to Fogg Atlas")}
      </a>
    </EmptyState>
  );
}
