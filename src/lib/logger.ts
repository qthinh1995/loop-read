export type LogFields = {
  event: string;
  accountId?: string;
  action?: string;
  origin?: "user" | "automatic";
  keySource?: "saved" | "personal" | "free";
  outcome?: string;
  durationMs?: number;
  statusCode?: number;
  category?: string;
};

const ALLOWED_FIELDS = [
  "event",
  "accountId",
  "action",
  "origin",
  "keySource",
  "outcome",
  "durationMs",
  "statusCode",
  "category",
] as const satisfies readonly (keyof LogFields)[];

type Level = "info" | "warn" | "error";

function write(level: Level, fields: LogFields) {
  const entry: Record<string, string | number> = { level, time: new Date().toISOString() };
  const source = fields as Record<string, unknown>;
  for (const field of ALLOWED_FIELDS) {
    const value = source[field];
    if (typeof value === "string" || typeof value === "number") entry[field] = value;
  }
  const line = JSON.stringify(entry);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.info(line);
}

export const logger = {
  info: (fields: LogFields) => write("info", fields),
  warn: (fields: LogFields) => write("warn", fields),
  error: (fields: LogFields) => write("error", fields),
};
