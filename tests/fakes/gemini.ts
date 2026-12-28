import { createServer, type IncomingMessage, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { pathToFileURL } from "node:url";

export type FakeResponse =
  | { kind: "ok"; text?: string; delayMs?: number }
  | { kind: "invalid_key"; delayMs?: number }
  | { kind: "status"; status: number; message?: string; delayMs?: number }
  | { kind: "hang" };

export type RecordedRequest = { apiKey: string; path: string; body: Record<string, unknown> };

export type FakeGemini = {
  url: string;
  requests: RecordedRequest[];
  /** Queues responses for one key, or for any key when `apiKey` is omitted. */
  script: (responses: FakeResponse[], apiKey?: string) => void;
  /** Sets the standing response for one key. */
  setKey: (apiKey: string, response: FakeResponse) => void;
  reset: () => void;
  close: () => Promise<void>;
};

async function readBody(request: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk as Buffer);
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
}

/** Keys with these prefixes get a fixed behavior, which end-to-end tests rely on. */
function defaultFor(apiKey: string): FakeResponse {
  if (apiKey.startsWith("invalid-")) return { kind: "invalid_key" };
  if (apiKey.startsWith("quota-")) return { kind: "status", status: 429 };
  if (apiKey.startsWith("down-")) return { kind: "status", status: 503 };
  return { kind: "ok" };
}

function errorBody(code: number, status: string, message: string, details?: unknown[]) {
  return { error: { code, status, message, ...(details ? { details } : {}) } };
}

export async function startFakeGemini(port = 0): Promise<FakeGemini> {
  const requests: RecordedRequest[] = [];
  const queues = new Map<string, FakeResponse[]>();
  const standing = new Map<string, FakeResponse>();

  const server: Server = createServer(async (request, response) => {
    const url = new URL(request.url ?? "/", "http://fake");
    const send = (status: number, body: unknown) => {
      response.writeHead(status, { "content-type": "application/json" });
      response.end(JSON.stringify(body));
    };
    if (url.pathname === "/__health") return send(200, { ok: true });

    const header = request.headers["x-goog-api-key"];
    const apiKey = (Array.isArray(header) ? header[0] : header) ?? url.searchParams.get("key") ?? "";
    const body = await readBody(request);
    requests.push({ apiKey, path: url.pathname, body });

    const next =
      queues.get(apiKey)?.shift() ?? queues.get("*")?.shift() ?? standing.get(apiKey) ?? defaultFor(apiKey);

    if (next.kind === "hang") return;
    if (next.delayMs) await new Promise((resolve) => setTimeout(resolve, next.delayMs));

    if (next.kind === "invalid_key") {
      return send(
        400,
        errorBody(400, "INVALID_ARGUMENT", "API key not valid. Please pass a valid API key.", [
          { "@type": "type.googleapis.com/google.rpc.ErrorInfo", reason: "API_KEY_INVALID" },
        ]),
      );
    }
    if (next.kind === "status") {
      const status = next.status === 429 ? "RESOURCE_EXHAUSTED" : next.status >= 500 ? "UNAVAILABLE" : "PERMISSION_DENIED";
      return send(next.status, errorBody(next.status, status, next.message ?? `Fake error ${next.status}`));
    }
    send(200, {
      candidates: [
        {
          content: { role: "model", parts: [{ text: next.text ?? JSON.stringify({ answer: "ok" }) }] },
          finishReason: "STOP",
        },
      ],
    });
  });

  await new Promise<void>((resolve) => server.listen(port, "127.0.0.1", resolve));
  const address = server.address() as AddressInfo;

  return {
    url: `http://127.0.0.1:${address.port}`,
    requests,
    script: (responses, apiKey = "*") => {
      queues.set(apiKey, [...(queues.get(apiKey) ?? []), ...responses]);
    },
    setKey: (apiKey, response) => {
      standing.set(apiKey, response);
    },
    reset: () => {
      requests.length = 0;
      queues.clear();
      standing.clear();
    },
    close: () =>
      new Promise((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href && process.env.FAKE_GEMINI_PORT) {
  await startFakeGemini(Number(process.env.FAKE_GEMINI_PORT));
}
