"use client";
import { useLanguage } from "./Language";
import type { ReactNode } from "react";
export default function EmptyState({
  title,
  detail,
  icon = "/logo.png",
  children,
  page = false,
}: {
  page?: boolean;
  title: string;
  detail?: string;
  icon?: string;
  children?: ReactNode;
}) {
  const { ui } = useLanguage();
  const Container = page ? "main" : "div";
  const Heading = page ? "h1" : "h2";
  return (
    <Container className="empty noData">
      <img src={icon} width="48" height="48" alt="" />
      <Heading>{ui(title)}</Heading>
      {detail && <p>{ui(detail)}</p>}
      {children}
    </Container>
  );
}
