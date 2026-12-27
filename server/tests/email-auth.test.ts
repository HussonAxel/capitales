import { describe, expect, it } from 'vitest'
import { createResendSender, type EmailMessage } from '../email.ts'
import { buildPasswordResetEmail, buildVerificationEmail } from '../emailTemplates.ts'
import { BASE, extractCookieHeader, startApp } from './helpers.ts'

function extractLink(text: string): string {
  const match = text.match(/https?:\/\/\S+/)
  if (!match) throw new Error(`Aucun lien trouvé dans l’e-mail : ${text}`)
  return match[0]
}

describe('vérification d’e-mail et réinitialisation de mot de passe', () => {
  it('exige la vérification d’e-mail à l’inscription, connecte au clic et protège contre l’énumération', async () => {
    const sent: EmailMessage[] = []
    const app = startApp({
      emailSender: async (message) => {
        sent.push(message)
      },
    })
    await app.ready()

    const healthRes = await app.handler(new Request(`${BASE}/api/health`))
    expect(healthRes.status).toBe(200)
    expect(await healthRes.json()).toEqual({
      ok: true,
      emailEnabled: true,
      requireEmailVerification: true,
    })

    const email = 'camille@meridien.test'
    const password = 'Camille-Initial-Password-2026!'

    const signUpRes = await app.handler(
      new Request(`${BASE}/api/auth/sign-up/email`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: BASE,
          'x-capitule-language': 'fr',
        },
        body: JSON.stringify({
          name: 'Camille',
          email,
          password,
          callbackURL: '/?verified=1',
        }),
      }),
    )
    expect(signUpRes.status).toBe(200)
    const signUpBody = (await signUpRes.json()) as { token: string | null }
    expect(signUpBody.token).toBeNull()
    expect(extractCookieHeader(signUpRes)).toBe('')
    expect(sent).toHaveLength(1)
    expect(sent[0].to).toBe(email)
    expect(sent[0].subject).toContain('Confirme')

    // Connexion refusée tant que l’adresse n’est pas confirmée
    const blockedSignIn = await app.handler(
      new Request(`${BASE}/api/auth/sign-in/email`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: BASE },
        body: JSON.stringify({ email, password }),
      }),
    )
    expect(blockedSignIn.status).toBe(403)
    const blockedBody = (await blockedSignIn.json()) as { code: string }
    expect(blockedBody.code).toBe('EMAIL_NOT_VERIFIED')

    // Renvoi d’e-mail : fonctionne pour un compte en attente et reste générique pour un inconnu
    const resendUnknown = await app.handler(
      new Request(`${BASE}/api/auth/send-verification-email`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: BASE },
        body: JSON.stringify({ email: 'inconnu@meridien.test', callbackURL: '/?verified=1' }),
      }),
    )
    expect(resendUnknown.status).toBe(200)
    expect(sent).toHaveLength(1)

    const resendKnown = await app.handler(
      new Request(`${BASE}/api/auth/send-verification-email`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: BASE },
        body: JSON.stringify({ email, callbackURL: '/?verified=1' }),
      }),
    )
    expect(resendKnown.status).toBe(200)
    expect(sent).toHaveLength(2)

    // Un lien de vérification invalide redirige avec un code d’erreur
    const badVerify = await app.handler(
      new Request(
        `${BASE}/api/auth/verify-email?token=not-a-valid-jwt&callbackURL=${encodeURIComponent('/?verified=1')}`,
      ),
    )
    expect(badVerify.status).toBe(302)
    expect(badVerify.headers.get('location')).toContain('error=INVALID_TOKEN')

    // Le clic sur le lien valide confirme le compte et connecte automatiquement
    const verifyUrl = extractLink(sent[1].text)
    const verifyRes = await app.handler(new Request(verifyUrl))
    expect(verifyRes.status).toBe(302)
    expect(verifyRes.headers.get('location')).toBe('/?verified=1')
    const cookie = extractCookieHeader(verifyRes)
    expect(cookie).toBeTruthy()

    const statsRes = await app.handler(new Request(`${BASE}/api/stats`, { headers: { cookie } }))
    expect(statsRes.status).toBe(200)
  })

  it('réinitialise le mot de passe, révoque les sessions actives et interdit la réutilisation du jeton', async () => {
    const sent: EmailMessage[] = []
    const app = startApp({
      emailSender: async (message) => {
        sent.push(message)
      },
    })
    await app.ready()

    const email = 'nora@meridien.test'
    const oldPassword = 'Nora-Old-Password-2026!'
    const newPassword = 'Nora-New-Password-2026!'

    // Création et vérification du compte
    await app.handler(
      new Request(`${BASE}/api/auth/sign-up/email`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: BASE },
        body: JSON.stringify({ name: 'Nora', email, password: oldPassword }),
      }),
    )
    const verifyRes = await app.handler(new Request(extractLink(sent[0].text)))
    const oldCookie = extractCookieHeader(verifyRes)
    expect(oldCookie).toBeTruthy()

    // Demande de reset pour un e-mail inexistant : 200 sans envoyer d’e-mail
    const unknownReset = await app.handler(
      new Request(`${BASE}/api/auth/request-password-reset`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: BASE },
        body: JSON.stringify({
          email: 'absent@meridien.test',
          redirectTo: `${BASE}/reset-password`,
        }),
      }),
    )
    expect(unknownReset.status).toBe(200)
    expect(sent).toHaveLength(1)

    // Demande de reset en anglais pour Nora
    const reqReset = await app.handler(
      new Request(`${BASE}/api/auth/request-password-reset`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: BASE,
          'x-capitule-language': 'en',
        },
        body: JSON.stringify({
          email,
          redirectTo: `${BASE}/reset-password`,
        }),
      }),
    )
    expect(reqReset.status).toBe(200)
    expect(sent).toHaveLength(2)
    expect(sent[1].to).toBe(email)
    expect(sent[1].subject).toContain('Reset your password')

    // Callback GET avec jeton invalide -> redirection erreur
    const badCallback = await app.handler(
      new Request(
        `${BASE}/api/auth/reset-password/bad-token?callbackURL=${encodeURIComponent(`${BASE}/reset-password`)}`,
      ),
    )
    expect(badCallback.status).toBe(302)
    expect(badCallback.headers.get('location')).toContain('error=INVALID_TOKEN')

    // Callback GET avec le vrai lien -> redirection vers /reset-password?token=...
    const resetLink = extractLink(sent[1].text)
    const callbackRes = await app.handler(new Request(resetLink))
    expect(callbackRes.status).toBe(302)
    const redirectLocation = callbackRes.headers.get('location') ?? ''
    const token = new URL(redirectLocation).searchParams.get('token')
    expect(token).toBeTruthy()

    // Mot de passe trop court refusé
    const weakReset = await app.handler(
      new Request(`${BASE}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: BASE },
        body: JSON.stringify({ newPassword: 'court', token }),
      }),
    )
    expect(weakReset.status).toBe(400)

    // Réinitialisation valide
    const resetOk = await app.handler(
      new Request(`${BASE}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: BASE },
        body: JSON.stringify({ newPassword, token }),
      }),
    )
    expect(resetOk.status).toBe(200)

    // Le jeton est à usage unique
    const replay = await app.handler(
      new Request(`${BASE}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: BASE },
        body: JSON.stringify({ newPassword: 'Another-Password-2026!', token }),
      }),
    )
    expect(replay.status).toBe(400)

    // L’ancienne session est immédiatement révoquée
    const revokedStats = await app.handler(
      new Request(`${BASE}/api/stats`, { headers: { cookie: oldCookie } }),
    )
    expect(revokedStats.status).toBe(401)

    // Ancien mot de passe refusé, nouveau accepté
    const oldLogin = await app.handler(
      new Request(`${BASE}/api/auth/sign-in/email`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: BASE },
        body: JSON.stringify({ email, password: oldPassword }),
      }),
    )
    expect(oldLogin.status).toBe(401)

    const newLogin = await app.handler(
      new Request(`${BASE}/api/auth/sign-in/email`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: BASE },
        body: JSON.stringify({ email, password: newPassword }),
      }),
    )
    expect(newLogin.status).toBe(200)
  })

  it('échappe le HTML dans les e-mails et appelle correctement l’API Resend', async () => {
    const htmlEmail = buildVerificationEmail({
      name: '<script>alert("xss")</script>',
      url: 'https://capitule.axelhsn.fr/api/auth/verify-email?token=abc&callbackURL=%2F',
      language: 'fr',
    })
    expect(htmlEmail.html).not.toContain('<script>')
    expect(htmlEmail.html).toContain('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;')
    expect(htmlEmail.html).toContain('&amp;callbackURL=')

    const resetEmail = buildPasswordResetEmail({
      name: 'Alex',
      url: 'https://capitule.axelhsn.fr/api/auth/reset-password/tok?callbackURL=x',
      language: 'en',
    })
    expect(resetEmail.subject).toContain('Reset')
    expect(resetEmail.text).toContain('https://capitule.axelhsn.fr/api/auth/reset-password/tok')

    const calls: Array<{ url: string; init?: RequestInit }> = []
    const okSender = createResendSender(
      're_test_secret_123456',
      'Capitule <noreply@send.axelhsn.fr>',
      async (input, init) => {
        calls.push({ url: String(input), init })
        return new Response(JSON.stringify({ id: 'email_123' }), { status: 200 })
      },
    )
    await okSender({
      to: 'dest@exemple.fr',
      subject: 'Test',
      html: '<p>Bonjour</p>',
      text: 'Bonjour',
    })
    expect(calls).toHaveLength(1)
    expect(calls[0].url).toBe('https://api.resend.com/emails')
    expect((calls[0].init?.headers as Record<string, string>).authorization).toBe(
      'Bearer re_test_secret_123456',
    )
    expect(JSON.parse(String(calls[0].init?.body))).toEqual({
      from: 'Capitule <noreply@send.axelhsn.fr>',
      to: ['dest@exemple.fr'],
      subject: 'Test',
      html: '<p>Bonjour</p>',
      text: 'Bonjour',
    })

    const failSender = createResendSender(
      're_secret_never_logged',
      'Capitule <noreply@send.axelhsn.fr>',
      async () => new Response('Forbidden', { status: 403 }),
    )
    await expect(
      failSender({ to: 'dest@exemple.fr', subject: 'Test', html: '<p>x</p>', text: 'x' }),
    ).rejects.toThrow('HTTP 403')
  })
})
