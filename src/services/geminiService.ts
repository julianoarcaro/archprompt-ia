import { ContextInfo, GenerationResult } from "../types";

export async function generateArchitecturalPrompts(
  archPrintBase64: string,
  lightingRefBase64: string,
  context: ContextInfo
): Promise<GenerationResult> {
  const response = await fetch('/api/generate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      archPrintBase64,
      lightingRefBase64,
      context
    })
  });

  if (!response.ok) {
    throw new Error('Failed to generate prompts');
  }

  return response.json();
}
