/** Shared SDK result decoder; used by protocol tests and the real browser demonstration. */
export function toolText(result: unknown): string {
  if (!result || typeof result !== 'object' || !('content' in result) || !Array.isArray(result.content)) throw new Error('MCP text content unavailable.');
  const item: unknown = result.content[0];
  if (!item || typeof item !== 'object' || !('type' in item) || item.type !== 'text' || !('text' in item) || typeof item.text !== 'string') throw new Error('MCP server did not return text content.');
  return item.text;
}
