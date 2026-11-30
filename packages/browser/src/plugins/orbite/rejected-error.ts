/**
 * The API refused the payload (4xx other than 429). Retrying the same payload won't help,
 * so the event is logged and counted instead of being retried or silently dropped.
 */
export class RejectedError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
    this.name = 'RejectedError'
  }
}

export const PAYLOAD_TOO_LARGE = 413

/** Removes `context.cookies`, the usual reason a single event is too large. */
export function withoutCookies<T extends object>(payload: T): T | undefined {
  const context = (payload as { context?: Record<string, unknown> }).context
  if (!context || !context.cookies) return undefined
  const { cookies: _cookies, ...rest } = context
  return { ...payload, context: rest }
}
