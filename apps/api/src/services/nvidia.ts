const NVIDIA_CHAT_COMPLETIONS_URL = "https://integrate.api.nvidia.com/v1/chat/completions";

interface NvidiaChatInput {
  apiKey: string;
  model: string;
  system: string;
  user: string;
  maxTokens: number;
  timeoutMs: number;
}

export async function nvidiaChatCompletion(input: NvidiaChatInput, fetcher: typeof fetch = fetch): Promise<string> {
  const response = await fetcher(NVIDIA_CHAT_COMPLETIONS_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${input.apiKey}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      model: input.model,
      messages: [
        { role: "system", content: input.system },
        { role: "user", content: input.user },
      ],
      max_tokens: input.maxTokens,
    }),
    signal: AbortSignal.timeout(input.timeoutMs),
  });

  if (!response.ok) {
    throw new Error(`NVIDIA chat completion failed with HTTP ${response.status}.`);
  }

  const payload: unknown = await response.json();
  if (typeof payload !== "object" || payload === null || !("choices" in payload) || !Array.isArray(payload.choices)) {
    throw new Error("NVIDIA returned an invalid chat completion response.");
  }

  const firstChoice: unknown = payload.choices[0];
  if (typeof firstChoice !== "object" || firstChoice === null || !("message" in firstChoice)) {
    throw new Error("NVIDIA returned an empty chat completion response.");
  }

  const message: unknown = firstChoice.message;
  if (typeof message !== "object" || message === null || !("content" in message) || typeof message.content !== "string") {
    throw new Error("NVIDIA returned an invalid chat completion message.");
  }

  return message.content;
}
