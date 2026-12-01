const encoder = new TextEncoder();

export function sseEvent(data: unknown, event?: string) {
  const prefix = event ? `event: ${event}\n` : "";
  return encoder.encode(`${prefix}data: ${JSON.stringify(data)}\n\n`);
}
