import { localModels, type LocalModel } from "./model";

const endpoint = "http://127.0.0.1:11434/api/";
export async function installedModels(
  signal?: AbortSignal,
): Promise<LocalModel[]> {
  try {
    const timer = AbortSignal.timeout(1600);
    const res = await fetch(endpoint + "tags", {
      cache: "no-store",
      redirect: "error",
      signal: signal ? AbortSignal.any([signal, timer]) : timer,
    });
    if (!res.ok) return [];
    const data = await res.json();
    return localModels.filter((id) =>
      data.models.some(
        (m: { name: string; remote_host?: string }) =>
          m.name === id && !m.remote_host,
      ),
    );
  } catch {
    return [];
  }
}
export async function localReview(
  id: LocalModel,
  prompt: string,
  signal: AbortSignal,
) {
  if (!(await installedModels(signal)).includes(id))
    throw Error(
      "Local reviewer unavailable. Start Ollama with " +
        id +
        " or skip this optional check.",
    );
  const res = await fetch(endpoint + "chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    redirect: "error",
    signal: AbortSignal.any([signal, AbortSignal.timeout(180000)]),
    body: JSON.stringify({
      model: id,
      messages: [{ role: "user", content: prompt }],
      stream: false,
      options: { num_ctx: 8192, num_predict: 1200, temperature: 0.1 },
    }),
  });
  if (!res.ok)
    throw Error("Local model failed. Retry or skip this optional check.");
  const answer = (await res.json()).message?.content;
  if (typeof answer !== "string" || !answer.trim())
    throw Error("Local reviewer returned no usable text. Retry or skip.");
  return answer.trim().slice(0, 6000);
}
