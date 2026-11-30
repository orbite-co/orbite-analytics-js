/**
 * First-party cookies that ad networks and attribution tools set on the customer's site.
 *
 * Only these cookies are forwarded to Orbite in `context.cookies`, so that downstream
 * platforms (Meta CAPI, Google Ads, TikTok Events API, ...) can match events server-side.
 * Every other cookie on the page (login sessions, CSRF tokens, app state, ...) is never sent.
 *
 * Each entry is an exact cookie name, or a prefix when it ends with `*`.
 * Keep the list grouped by network and documented in packages/browser/README.md.
 */
export const AD_COOKIES: Readonly<Record<string, readonly string[]>> = {
  // Meta (Facebook / Instagram) Pixel and Conversions API
  meta: ['_fbp', '_fbc'],
  // Google Analytics 4 / Universal Analytics
  googleAnalytics: ['_ga', '_ga_*', '_gid', '_gat*', '_gac_*'],
  // Google Ads, Floodlight / Campaign Manager 360, Google tag conversion linker
  // (_gcl_aw: gclid, _gcl_gb: gbraid, _gcl_ag: wbraid, _gcl_dc: dclid, _gcl_au: conversion linker)
  googleAds: ['_gcl_*'],
  // Google tag server-side (first-party mode) identifiers
  googleServerSide: ['FPID', 'FPLC', 'FPAU', 'FPGCLAW', 'FPGCLDC', 'FPGCLGB'],
  // Google AdSense / Ad Manager first-party cookies
  googleAdManager: ['__gads', '__gpi', '__eoi'],
  // TikTok Pixel and Events API
  tiktok: ['_ttp', 'ttclid', '_tt_enable_cookie'],
  // Microsoft Advertising (Bing UET) and Microsoft Clarity
  microsoft: ['_uetsid', '_uetvid', '_uetmsclkid', '_clck', '_clsk'],
  // LinkedIn Insight Tag
  linkedin: ['li_fat_id', 'li_giant', 'ln_or'],
  // Pinterest Tag
  pinterest: ['_pin_unauth', '_pinterest_ct_ua', '_epik', '_derived_epik'],
  // Snap Pixel
  snapchat: ['_scid', '_scid_r', '_sctr', '_schn', '_ScCbts'],
  // Reddit Pixel
  reddit: ['_rdt_uuid', '_rdt_cid'],
  // X (Twitter) Pixel
  x: ['_twclid'],
  // Criteo OneTag
  criteo: ['cto_bundle', 'cto_bidid'],
  // Quantcast
  quantcast: ['_qca'],
  // Yandex Metrica / Yandex Direct
  yandex: ['_ym_uid', '_ym_d', '_ym_isad'],
  // HubSpot tracking code
  hubspot: ['hubspotutk', '__hstc', '__hssc', '__hssrc'],
  // Klaviyo onsite tracking
  klaviyo: ['__kla_id'],
}

/**
 * Names that look like credentials or sessions. A custom `cookieAllowlist` entry that
 * matches one of these is ignored, so a broad pattern can't leak a login session.
 */
const SENSITIVE_COOKIE_RE =
  /(sess|auth|token|jwt|csrf|xsrf|passw|secret|^sid$|^connect\.sid$|^__clerk|^__host-|^__secure-|^sb-.*-auth)/i

const matchesPattern = (name: string, pattern: string): boolean =>
  pattern.endsWith('*')
    ? name.startsWith(pattern.slice(0, -1))
    : name === pattern

// no Array.prototype.flat: this bundle still supports older browsers
const BUILT_IN_PATTERNS: readonly string[] = Object.keys(AD_COOKIES).reduce(
  (all, network) => all.concat(AD_COOKIES[network]),
  [] as string[]
)

export function isAdCookie(
  name: string,
  extraAllowlist: string[] = []
): boolean {
  if (BUILT_IN_PATTERNS.some((p) => matchesPattern(name, p))) return true
  return (
    !SENSITIVE_COOKIE_RE.test(name) &&
    extraAllowlist.some((p) => matchesPattern(name, p))
  )
}

/**
 * Picks the ad / attribution cookies out of all the cookies readable on the page.
 */
export function pickAdCookies(
  cookies: Record<string, string>,
  extraAllowlist: string[] = []
): Record<string, string> {
  const picked: Record<string, string> = {}
  Object.keys(cookies).forEach((name) => {
    if (isAdCookie(name, extraAllowlist)) {
      picked[name] = cookies[name]
    }
  })
  return picked
}
