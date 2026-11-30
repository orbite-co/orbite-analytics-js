import { Plugin } from '../../core/plugin'
import { Context } from '../../core/context'
import { OrbiteEvent } from '../../core/events'
import fetch from 'node-fetch'
import { version } from '../../generated/version'
import { ORBITE_API_HOST } from '../../core/constants'

interface AnalyticsNodeSettings {
  writeKey: string
  name: string
  type: Plugin['type']
  version: string
  /** API host, e.g. `cdp.orbite.co/v1` (default) or a proxy / regional endpoint */
  apiHost?: string
  protocol?: 'http' | 'https'
}

const btoa = (val: string): string => Buffer.from(val).toString('base64')

export async function post(
  event: OrbiteEvent,
  writeKey: string,
  apiHost: string = ORBITE_API_HOST,
  protocol = 'https'
): Promise<OrbiteEvent> {
  const res = await fetch(`${protocol}://${apiHost}/${event.type}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'analytics-node-next/latest',
      Authorization: `Basic ${btoa(writeKey)}`,
    },
    body: JSON.stringify(event),
  })

  if (!res.ok) {
    throw new Error('Message Rejected')
  }

  return event
}

export function analyticsNode(settings: AnalyticsNodeSettings): Plugin {
  const send = async (ctx: Context): Promise<Context> => {
    ctx.updateEvent('context.library.name', 'analytics-node-next')
    ctx.updateEvent('context.library.version', version)
    ctx.updateEvent('_metadata.nodeVersion', process.versions.node)

    await post(
      ctx.event,
      settings.writeKey,
      settings.apiHost,
      settings.protocol
    )
    return ctx
  }

  const plugin: Plugin = {
    name: settings.name,
    type: settings.type,
    version: settings.version,

    load: (ctx) => Promise.resolve(ctx),
    isLoaded: () => true,

    track: send,
    identify: send,
    page: send,
    alias: send,
    group: send,
    screen: send,
  }

  return plugin
}
