// Talks to /api/financial-agent. The chat endpoint streams Server-Sent
// Events, which `fetch` + `ReadableStream` handle fine — we don't use
// `EventSource` because it can't send an Authorization header, and putting
// the JWT in a query string would leak it into server/proxy logs.

import { BASE_URL, TokenStore } from './api'
import type { ChatMessage, StreamChunk } from '../types/financialAgent'

function authHeaders(): HeadersInit {
  const token = TokenStore.getAccess()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export async function fetchConversationHistory(): Promise<{
  messages: Pick<ChatMessage, 'role' | 'content' | 'createdAt'>[]
  suggestedChips: string[]
}> {
  const res = await fetch(`${BASE_URL}/financial-agent/history`, { headers: authHeaders() })
  if (!res.ok) throw new Error('Failed to load conversation history')
  const data = await res.json()
  return { messages: data.messages, suggestedChips: data.suggestedChips }
}

export async function clearConversationHistory(): Promise<void> {
  const res = await fetch(`${BASE_URL}/financial-agent/history`, {
    method: 'DELETE',
    headers: authHeaders(),
  })
  if (!res.ok) throw new Error('Failed to clear conversation history')
}

/**
 * Streams one chat turn, invoking `onChunk` for every SSE frame as it
 * arrives. Resolves once the stream ends (after a `done` or `error` frame).
 */
export async function streamChat(
  message: string,
  onChunk: (chunk: StreamChunk) => void,
  signal?: AbortSignal,
): Promise<void> {
  const res = await fetch(`${BASE_URL}/financial-agent/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ message }),
    signal,
  })

  if (!res.ok || !res.body) {
    onChunk({ type: 'error', message: "Sorry, I couldn't reach the assistant. Please try again." })
    return
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  for (;;) {
    const { value, done } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })

    // SSE frames are separated by a blank line; each starts with "data: ".
    const frames = buffer.split('\n\n')
    buffer = frames.pop() ?? '' // last chunk may be incomplete — keep it for next read

    for (const frame of frames) {
      const line = frame.trim()
      if (!line.startsWith('data:')) continue
      const json = line.slice('data:'.length).trim()
      if (!json) continue

      try {
        onChunk(JSON.parse(json) as StreamChunk)
      } catch {
        // Malformed frame — skip rather than crash the stream.
      }
    }
  }
}
