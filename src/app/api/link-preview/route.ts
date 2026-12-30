import {parse} from 'parse5'

import {consumeConfiguredRateLimit} from '@/server/auth/configured-rate-limit'
import {isSameOriginMutation} from '@/server/auth/mutation-origin'
import {getClientAddress, shouldTrustProxy} from '@/server/auth/request-context'
import {
  InvalidRequestBodyError,
  readBoundedText,
  RequestBodyTooLargeError,
} from '@/server/http/bounded-body'

import {
  fetchSafeHtml,
  LinkPreviewSecurityError,
  validatePreviewUrl,
} from '../../../server/security/safe-link-preview'

const MAX_REQUEST_BYTES = 4 * 1024
const MAX_DESCRIPTION_LENGTH = 500
const MAX_TITLE_LENGTH = 200
const IP_RATE_LIMIT_POLICY = Object.freeze({limit: 12, windowMs: 60_000})
const HOST_RATE_LIMIT_POLICY = Object.freeze({limit: 60, windowMs: 60_000})

export async function POST(request: Request) {
  try {
    if (!isSameOriginMutation(request, getAppOrigin())) {
      return json({message: 'Request is not allowed.'}, 403)
    }

    const rawBody = await readBoundedText(request, MAX_REQUEST_BYTES)
    const payload = JSON.parse(rawBody) as unknown
    const link = readLink(payload)

    // Validate before DNS/network work so malformed input fails quickly.
    const target = validatePreviewUrl(link)
    const networkLimit = await consumeConfiguredRateLimit({
      action: 'link_preview_ip',
      identifier: getClientAddress(request, shouldTrustProxy()),
      policy: IP_RATE_LIMIT_POLICY,
    })

    if (!networkLimit.allowed) {
      return tooManyRequests(networkLimit.retryAfterSeconds)
    }

    const hostLimit = await consumeConfiguredRateLimit({
      action: 'link_preview_host',
      identifier: normalizeTargetHost(target),
      policy: HOST_RATE_LIMIT_POLICY,
    })

    if (!hostLimit.allowed) {
      return tooManyRequests(hostLimit.retryAfterSeconds)
    }

    const result = await fetchSafeHtml(target)
    const metadata = readMetadata(result.html)

    return json(
      {
        data: {
          description: normalizeText(
            metadata.description,
            MAX_DESCRIPTION_LENGTH,
          ),
          image: readPreviewImage(metadata.image, result.finalUrl),
          title: normalizeText(metadata.title, MAX_TITLE_LENGTH),
          url: result.finalUrl.href,
        },
      },
      200,
    )
  } catch (error) {
    if (error instanceof RequestBodyTooLargeError) {
      return json({message: 'The request body is too large.'}, 413)
    }

    if (
      error instanceof InvalidRequestBodyError ||
      error instanceof SyntaxError ||
      (error instanceof LinkPreviewSecurityError &&
        error.kind === 'invalid-url')
    ) {
      return json({message: 'A valid link is required.'}, 400)
    }

    if (error instanceof LinkPreviewSecurityError) {
      return json(
        {message: 'Unable to retrieve a preview for this link.'},
        error.kind === 'timeout' ? 504 : 422,
      )
    }

    console.error('Unexpected link preview failure', {
      error: error instanceof Error ? error.message : 'Unknown error',
    })

    return json({message: 'Unable to retrieve a preview for this link.'}, 500)
  }
}

function getAppOrigin() {
  const configured =
    process.env.NEXT_PUBLIC_APP_URL?.trim() || process.env.NEXTAUTH_URL?.trim()

  if (!configured) {
    throw new Error('Link preview application origin is not configured')
  }

  return new URL(configured).origin
}

function json(payload: unknown, status: number, headers?: HeadersInit) {
  return Response.json(payload, {
    headers: {'Cache-Control': 'private, no-store', ...headers},
    status,
  })
}

function tooManyRequests(retryAfterSeconds: number) {
  return json({message: 'Too many requests. Please try again later.'}, 429, {
    'Retry-After': String(retryAfterSeconds),
  })
}

function normalizeTargetHost(target: URL) {
  return target.hostname
    .toLowerCase()
    .replace(/^\[|\]$/g, '')
    .replace(/\.$/, '')
}

function readLink(payload: unknown): string {
  if (
    typeof payload !== 'object' ||
    payload === null ||
    !('link' in payload) ||
    typeof payload.link !== 'string' ||
    payload.link.trim().length === 0
  ) {
    throw new LinkPreviewSecurityError(
      'The preview URL is invalid.',
      'invalid-url',
    )
  }

  return payload.link.trim()
}

// Read HTML in document order without evaluating scripts or following embedded links.
function readMetadata(html: string) {
  const pending = parse(html).childNodes.slice().reverse()
  const meta = new Map<string, string | undefined>()
  const titles: string[] = []

  while (pending.length) {
    const node = pending.pop()

    if (!node || !('tagName' in node)) continue

    if (node.tagName === 'meta') {
      const content = node.attrs.find(attr => attr.name === 'content')?.value

      for (const {name, value} of node.attrs) {
        if (name !== 'name' && name !== 'property' && name !== 'itemprop')
          continue

        const key = `${name}:${value.toLowerCase()}`

        if (!meta.has(key)) meta.set(key, content)
      }
    } else if (node.tagName === 'title') {
      for (const child of node.childNodes) {
        if ('value' in child) titles.push(child.value)
      }
    }

    for (let index = node.childNodes.length - 1; index >= 0; index--) {
      pending.push(node.childNodes[index])
    }
  }

  return {
    description: meta.get('name:description'),
    image:
      meta.get('property:og:image') ||
      meta.get('name:twitter:image') ||
      meta.get('itemprop:image'),
    title:
      meta.get('property:og:title') ||
      meta.get('name:og:title') ||
      titles.join(''),
  }
}

function readPreviewImage(candidate: string | undefined, baseUrl: URL) {
  if (!candidate) return undefined

  try {
    return validatePreviewUrl(new URL(candidate, baseUrl)).href
  } catch {
    return undefined
  }
}

function normalizeText(value: string | undefined, maxLength: number) {
  if (!value) return undefined

  return value.replace(/\s+/g, ' ').trim().slice(0, maxLength) || undefined
}

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
