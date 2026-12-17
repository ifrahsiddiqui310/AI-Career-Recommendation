import { describe, expect, it, vi } from "vitest";
import { nvidiaChatCompletion } from "../src/services/nvidia.js";

const request = {
  apiKey: "test-nvidia-key",
  model: "nvidia/llama-3.1-nemotron-70b-instruct",
  system: "Return JSON only.",
  user: "Explain this result.",
  maxTokens: 200,
  timeoutMs: 1000,
};

describe("NVIDIA chat completions", () => {
  it("sends a server-side authenticated chat request and returns its content", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ choices: [{ message: { content: "{\"ok\":true}" } }] }), { status: 200 }),
    );

    await expect(nvidiaChatCompletion(request, fetcher)).resolves.toBe("{\"ok\":true}");
    expect(fetcher).toHaveBeenCalledOnce();
    const [url, init] = fetcher.mock.calls[0] ?? [];
    expect(url).toBe("https://integrate.api.nvidia.com/v1/chat/completions");
    expect(new Headers(init?.headers).get("authorization")).toBe("Bearer test-nvidia-key");
    expect(JSON.parse(String(init?.body))).toMatchObject({
      model: request.model,
      messages: [
        { role: "system", content: request.system },
        { role: "user", content: request.user },
      ],
      max_tokens: request.maxTokens,
    });
  });

  it("surfaces non-success status without exposing response content", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response("private error details", { status: 401 }));

    await expect(nvidiaChatCompletion(request, fetcher)).rejects.toThrow("HTTP 401");
    await expect(nvidiaChatCompletion(request, fetcher)).rejects.not.toThrow("private error details");
  });

  it("rejects malformed completion payloads", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ choices: [] }), { status: 200 }));

    await expect(nvidiaChatCompletion(request, fetcher)).rejects.toThrow("empty chat completion");
  });
});
