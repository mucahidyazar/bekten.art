import {DrizzleAdapter} from '@auth/drizzle-adapter'
import {and, eq, inArray} from 'drizzle-orm'
import {getServerSession, type NextAuthOptions} from 'next-auth'

import {db} from '@/db'
import {
  accounts,
  auditEvents,
  sessions,
  users,
  verificationTokens,
} from '@/db/schema'
import {getRequiredAuthSecret} from '@/server/auth/request-context'
import {safeAuthRedirect} from '@/server/auth/safe-redirect'
import {createStudioAdapter} from '@/server/studio-auth/adapter'
import {getConfiguredStudioMagicLink} from '@/server/studio-auth/configured-magic-link'
import {createStudioEmailProvider} from '@/server/studio-auth/email-provider'
import {
  isStudioAccountSigninAllowed,
  isStudioEditorRole,
} from '@/server/studio-auth/roles'

import type {PgTable} from 'drizzle-orm/pg-core'

let cachedAuthOptions: NextAuthOptions | undefined

export function auth() {
  return getServerSession(getAuthOptions())
}

export function getAuthOptions(): NextAuthOptions {
  if (cachedAuthOptions) return cachedAuthOptions

  const secret = getRequiredAuthSecret()
  const canonicalUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim() || process.env.NEXTAUTH_URL?.trim()
  const secureCookies =
    process.env.NODE_ENV === 'production' ||
    Boolean(canonicalUrl?.startsWith('https://'))
  const configuredStudioMagicLink = getConfiguredStudioMagicLink()
  const adapter = createStudioAdapter(
    DrizzleAdapter(db(), {
      accountsTable: accounts,
      // The existing sessions table keys by id and has a unique token index.
      // The adapter uses the token for equality lookups and updates.
      sessionsTable: sessions as unknown as Extract<
        NonNullable<Parameters<typeof DrizzleAdapter>[1]>['sessionsTable'],
        PgTable
      >,
      usersTable: users,
      verificationTokensTable: verificationTokens,
    }),
    configuredStudioMagicLink,
  )

  cachedAuthOptions = {
    adapter,
    callbacks: {
      async redirect({baseUrl, url}) {
        return safeAuthRedirect(url, baseUrl, '/dashboard')
      },
      async session({session, user}) {
        const role = (user as {role?: string}).role

        return {
          ...session,
          user: {
            ...session.user,
            id: user.id,
            role,
          },
        } as typeof session
      },
      async signIn({email, user}) {
        if (email?.verificationRequest) return true

        const studioUser = user as {
          role?: unknown
          studioStatus?: unknown
        }

        return (
          isStudioEditorRole(studioUser.role) &&
          isStudioAccountSigninAllowed(studioUser.studioStatus)
        )
      },
    },
    cookies: {
      sessionToken: {
        name: secureCookies
          ? '__Secure-next-auth.session-token'
          : 'next-auth.session-token',
        options: {
          httpOnly: true,
          path: '/',
          sameSite: 'lax',
          secure: secureCookies,
        },
      },
    },
    logger: {
      error(code) {
        console.error('Studio authentication failed', code)
      },
      warn(code) {
        console.warn('Studio authentication warning', code)
      },
    },
    events: {
      async signIn({isNewUser, user}) {
        const signedInAt = new Date()

        await db().transaction(async transaction => {
          const eligibleUser = and(
            eq(users.id, user.id),
            inArray(users.role, ['EDITOR', 'OWNER', 'ADMIN']),
          )

          await transaction
            .update(users)
            .set({
              acceptedAt: signedInAt,
              studioStatus: 'ACTIVE',
              suspendedAt: null,
            })
            .where(and(eligibleUser, eq(users.studioStatus, 'INVITED')))
          await transaction
            .update(users)
            .set({last_sign_in_at: signedInAt})
            .where(and(eligibleUser, eq(users.studioStatus, 'ACTIVE')))
          await transaction.insert(auditEvents).values({
            action: 'studio.sign-in.completed',
            actorUserId: user.id,
            entityType: 'StudioSession',
            metadata: {isNewUser: Boolean(isNewUser)},
          })
        })
      },
      async signOut({session}) {
        const userId = (session as {userId?: string} | undefined)?.userId

        await db()
          .insert(auditEvents)
          .values({
            action: 'studio.sign-out.completed',
            actorUserId: userId ?? null,
            entityType: 'StudioSession',
            metadata: {},
          })
      },
    },
    pages: {
      error: '/dashboard/sign-in',
      signIn: '/dashboard/sign-in',
    },
    providers: [
      createStudioEmailProvider({
        from: process.env.RESEND_FROM_EMAIL?.trim() || 'Bekten Studio',
        maxAge: 10 * 60,
        normalizeIdentifier: identifier =>
          configuredStudioMagicLink.normalizeIdentifier(identifier),
        secret,
        sendVerificationRequest: ({expires, identifier, token, url}) =>
          configuredStudioMagicLink.queueMail({
            expires,
            identifier,
            token,
            url,
          }),
      }),
    ],
    secret,
    session: {
      maxAge: 8 * 60 * 60,
      strategy: 'database',
      updateAge: 30 * 60,
    },
  }

  return cachedAuthOptions
}
