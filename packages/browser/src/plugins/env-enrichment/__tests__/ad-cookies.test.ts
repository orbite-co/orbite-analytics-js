import cookie from 'js-cookie'
import { Analytics } from '../../../core/analytics'
import { envEnrichment } from '..'
import { AD_COOKIES, isAdCookie, pickAdCookies } from '../ad-cookies'

describe('ad cookie allowlist', () => {
  it('keeps known ad-network cookies, including prefixed ones', () => {
    expect(
      pickAdCookies({
        _fbp: 'fb.1.1.1',
        _fbc: 'fb.1.1.abc',
        _ga: 'GA1.1.1.1',
        _ga_ABC123: 'GS1.1',
        _gcl_aw: 'GCL.1.gclid',
        _ttp: 'tt',
        _uetvid: 'uet',
        li_fat_id: 'li',
        _scid: 'snap',
        _rdt_uuid: 'rdt',
      })
    ).toEqual({
      _fbp: 'fb.1.1.1',
      _fbc: 'fb.1.1.abc',
      _ga: 'GA1.1.1.1',
      _ga_ABC123: 'GS1.1',
      _gcl_aw: 'GCL.1.gclid',
      _ttp: 'tt',
      _uetvid: 'uet',
      li_fat_id: 'li',
      _scid: 'snap',
      _rdt_uuid: 'rdt',
    })
  })

  it('drops sessions, auth tokens and unknown cookies', () => {
    expect(
      pickAdCookies({
        __session: 'eyJhbGciOi.jwt',
        __client_uat: '123',
        'sb-abc-auth-token': 'x',
        'next-auth.session-token': 'x',
        connect_sid: 'x',
        csrftoken: 'x',
        cart_id: 'x',
        _fbp: 'fb.1.1.1',
      })
    ).toEqual({ _fbp: 'fb.1.1.1' })
  })

  it('accepts custom names and prefixes, but never session-looking ones', () => {
    const extra = ['_aff_id', 'partner_*', '*']
    expect(isAdCookie('_aff_id', extra)).toBe(true)
    expect(isAdCookie('partner_click', extra)).toBe(true)
    expect(isAdCookie('__session', extra)).toBe(false)
    expect(isAdCookie('access_token', extra)).toBe(false)
    expect(isAdCookie('XSRF-TOKEN', extra)).toBe(false)
  })

  it('documents every network with at least one cookie', () => {
    Object.values(AD_COOKIES).forEach((names) =>
      expect(names.length).toBeGreaterThan(0)
    )
  })
})

describe('envEnrichment context.cookies', () => {
  afterEach(() => {
    Object.keys(cookie.get()).map((k) => cookie.remove(k))
  })

  it('only forwards ad cookies (plus cookieAllowlist entries)', async () => {
    cookie.set('__session', 'eyJhbGciOi.jwt')
    cookie.set('_fbp', 'fb.1.1.1')
    cookie.set('_my_aff', 'a1')
    const analytics = new Analytics(
      { writeKey: 'foo' },
      { cookieAllowlist: ['_my_aff'] }
    )
    await analytics.register(envEnrichment)
    const ctx = await analytics.track('test')
    expect(ctx.event.context?.cookies).toEqual({
      _fbp: 'fb.1.1.1',
      _my_aff: 'a1',
    })
  })

  it('leaves context.cookies out when there are no ad cookies', async () => {
    cookie.set('__session', 'eyJhbGciOi.jwt')
    const analytics = new Analytics({ writeKey: 'foo' })
    await analytics.register(envEnrichment)
    const ctx = await analytics.track('test')
    expect(ctx.event.context?.cookies).toBeUndefined()
  })
})
