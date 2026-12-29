import type { Turn } from "./model";
export function completion(t: Turn) {
  return t.buildStudy
    ? "Compare the requested conditions using one outcome, units and editable inputs. Recalculate an example. Label assumed values and state what requires calibration."
    : t.abstractOnly
      ? "Use the supplied abstract only. Verify each claim."
      : t.lightweight
        ? "Apply the requested edit and preserve meaning."
        : "Address the request, separate hypotheses from findings, cite supplied evidence for empirical claims and disclose uncertainty.";
}
export function metrics(t: Turn) {
  const events = t.events || [],
    ends = events.filter((e) => e.type === "result"),
    controls = events.filter((e) => e.type === "control");
  const calls = ends.filter((e) =>
    /^(Codex|Gemini|OpenRouter)/.test(e.provider || ""),
  );
  const attempts = events.filter(
    (e) =>
      e.type === "start" && /^(Codex|Gemini|OpenRouter)/.test(e.provider || ""),
  );
  const finish = ends.at(-1)?.at;
  return {
    calls: calls.length,
    attempts: attempts.length,
    actions: controls.length,
    feedback: controls.filter((e) => e.guidance).length,
    seconds:
      t.status === "done" && finish
        ? Math.round((finish - t.time) / 1000)
        : null,
    verified: t.evidenceChecks?.filter((e) => e.status === "supported").length,
    checks: t.evidenceChecks?.length,
    accepted: !!t.accepted,
    retries: t.steps.filter((s) => s.kind === "maker" && (s.round || 1) > 1)
      .length,
  };
}
