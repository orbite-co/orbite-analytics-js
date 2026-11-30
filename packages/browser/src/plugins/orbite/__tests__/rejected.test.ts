import unfetch from 'unfetch'
import cookie from 'js-cookie'
import { orbite } from '..'
import { Analytics } from '../../../core/analytics'
import { envEnrichment } from '../../env-enrichment'
import { cdnSettingsMinimal } from '../../../test-helpers/fixtures'
import batch from '../batched-dispatcher'

jest.mock('unfetch', () => jest.fn())

const response = (status: number) =>
  ({ ok: status < 400, status, headers: new Headers() } as Response)
const bodies = () =>
  jest
    .mocked(unfetch)
    .mock.calls.map(([, init]) => JSON.parse(init!.body as string))

describe('Orbite: payloads the API rejects', () => {
  let warn: jest.SpyInstance
  beforeEach(() => {
    jest.mocked(unfetch).mockReset()
    window.localStorage.clear()
    warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
  })
  afterEach(() => {
    Object.keys(cookie.get()).map((k) => cookie.remove(k))
    warn.mockRestore()
  })

  async function setup() {
    const analytics = new Analytics({ writeKey: 'foo' })
    const plugin = await orbite(
      analytics,
      { apiKey: 'foo' },
      cdnSettingsMinimal.integrations
    )
    await analytics.register(plugin, envEnrichment)
    return analytics
  }

  it('does not retry a 400, and warns about it', async () => {
    jest.mocked(unfetch).mockResolvedValue(response(400))
    const analytics = await setup()
    const ctx = await analytics.track('test')
    expect(unfetch).toHaveBeenCalledTimes(1)
    expect(warn).toHaveBeenCalledWith('Payload rejected by the API: 400')
    expect(ctx.stats.metrics.map((m) => m.metric)).toContain('orbite.rejected')
  })

  it('retries a 413 once without context.cookies', async () => {
    cookie.set('_fbp', 'fb.1.1.1')
    jest
      .mocked(unfetch)
      .mockResolvedValueOnce(response(413))
      .mockResolvedValue(response(200))
    const analytics = await setup()
    await analytics.track('test')
    const [first, second] = bodies()
    expect(first.context.cookies).toEqual({ _fbp: 'fb.1.1.1' })
    expect(second.context.cookies).toBeUndefined()
    expect(unfetch).toHaveBeenCalledTimes(2)
  })

  it('batching: drops a rejected batch instead of retrying it', async () => {
    jest.mocked(unfetch).mockResolvedValue(response(401))
    const { dispatch } = batch('cdp.orbite.co/v1', { size: 1, timeout: 20 })
    await dispatch('x', { event: 'a' })
    // a retry would have been scheduled 20ms later
    await new Promise((r) => setTimeout(r, 100))
    expect(unfetch).toHaveBeenCalledTimes(1)
    expect(warn).toHaveBeenCalledWith('Payload rejected by the API: 401')
  })
})
