export type EmailLanguage = 'fr' | 'en'

export interface RenderedEmail {
  readonly subject: string
  readonly html: string
  readonly text: string
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

/**
 * Détermine la langue de l’e-mail à partir de l’en-tête applicatif
 * `x-capitule-language`, puis `accept-language`, avec repli sur le français.
 */
export function detectEmailLanguage(request?: Request): EmailLanguage {
  const explicit = request?.headers.get('x-capitule-language')?.trim().toLowerCase()
  if (explicit === 'en' || explicit === 'fr') return explicit

  const accept = request?.headers.get('accept-language')?.toLowerCase() ?? ''
  const primary = accept.split(',')[0]?.trim() ?? ''
  if (primary.startsWith('en')) return 'en'
  return 'fr'
}

function renderLayout({
  language,
  heading,
  greeting,
  intro,
  ctaLabel,
  url,
  expiry,
  footnote,
  fallback,
}: {
  language: EmailLanguage
  heading: string
  greeting: string
  intro: string
  ctaLabel: string
  url: string
  expiry: string
  footnote: string
  fallback: string
}): string {
  const safeUrl = escapeHtml(url)
  return `<!doctype html>
<html lang="${language}">
  <body style="margin:0;padding:24px;background:#f4f6ff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#111d4a;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #d5ddfc;border-radius:18px;padding:28px;">
      <tr>
        <td>
          <p style="margin:0 0 18px;font-size:15px;font-weight:700;letter-spacing:-0.02em;color:#1b45f5;">Capitule</p>
          <h1 style="margin:0 0 14px;font-size:22px;line-height:1.25;letter-spacing:-0.03em;color:#111d4a;">${escapeHtml(heading)}</h1>
          <p style="margin:0 0 10px;font-size:15px;line-height:1.5;color:#2e3d75;">${escapeHtml(greeting)}</p>
          <p style="margin:0 0 22px;font-size:15px;line-height:1.5;color:#2e3d75;">${escapeHtml(intro)}</p>
          <p style="margin:0 0 22px;">
            <a href="${safeUrl}" style="display:inline-block;padding:12px 22px;border-radius:12px;background:#1b45f5;color:#ffffff;font-size:15px;font-weight:600;text-decoration:none;">${escapeHtml(ctaLabel)}</a>
          </p>
          <p style="margin:0 0 10px;font-size:13.5px;line-height:1.5;color:#54659a;">${escapeHtml(expiry)}</p>
          <p style="margin:0 0 18px;font-size:13.5px;line-height:1.5;color:#54659a;">${escapeHtml(footnote)}</p>
          <p style="margin:0;padding-top:14px;border-top:1px solid #e7ecfe;font-size:12px;line-height:1.5;color:#6c7bb0;word-break:break-all;">${escapeHtml(fallback)}<br />${safeUrl}</p>
        </td>
      </tr>
    </table>
  </body>
</html>`
}

export function buildVerificationEmail({
  name,
  url,
  language,
}: {
  name: string
  url: string
  language: EmailLanguage
}): RenderedEmail {
  const safeName = name.trim() || (language === 'en' ? 'player' : 'joueur')
  if (language === 'en') {
    const subject = 'Confirm your email address — Capitule'
    const greeting = `Hi ${safeName},`
    const intro =
      'Click the button below to confirm your email address and activate your Capitule account.'
    const ctaLabel = 'Confirm my email'
    const expiry = 'This link is valid for 1 hour.'
    const footnote = 'If you did not create a Capitule account, you can safely ignore this email.'
    const fallback = 'If the button does not work, copy this link into your browser:'
    return {
      subject,
      html: renderLayout({
        language,
        heading: 'Confirm your email address',
        greeting,
        intro,
        ctaLabel,
        url,
        expiry,
        footnote,
        fallback,
      }),
      text: `${greeting}\n\n${intro}\n\n${url}\n\n${expiry}\n${footnote}\n`,
    }
  }

  const subject = 'Confirme ton adresse e-mail — Capitule'
  const greeting = `Bonjour ${safeName},`
  const intro =
    'Clique sur le bouton ci-dessous pour confirmer ton adresse e-mail et activer ton compte Capitule.'
  const ctaLabel = 'Confirmer mon adresse'
  const expiry = 'Ce lien est valable pendant 1 heure.'
  const footnote = 'Si tu n’as pas créé de compte sur Capitule, tu peux ignorer cet e-mail.'
  const fallback = 'Si le bouton ne fonctionne pas, copie ce lien dans ton navigateur :'
  return {
    subject,
    html: renderLayout({
      language,
      heading: 'Confirme ton adresse e-mail',
      greeting,
      intro,
      ctaLabel,
      url,
      expiry,
      footnote,
      fallback,
    }),
    text: `${greeting}\n\n${intro}\n\n${url}\n\n${expiry}\n${footnote}\n`,
  }
}

export function buildPasswordResetEmail({
  name,
  url,
  language,
}: {
  name: string
  url: string
  language: EmailLanguage
}): RenderedEmail {
  const safeName = name.trim() || (language === 'en' ? 'player' : 'joueur')
  if (language === 'en') {
    const subject = 'Reset your password — Capitule'
    const greeting = `Hi ${safeName},`
    const intro =
      'We received a request to reset your Capitule password. Click the button below to choose a new password.'
    const ctaLabel = 'Reset my password'
    const expiry = 'This link is valid for 1 hour and can only be used once.'
    const footnote =
      'If you did not request a password reset, you can ignore this email — your password will remain unchanged.'
    const fallback = 'If the button does not work, copy this link into your browser:'
    return {
      subject,
      html: renderLayout({
        language,
        heading: 'Reset your password',
        greeting,
        intro,
        ctaLabel,
        url,
        expiry,
        footnote,
        fallback,
      }),
      text: `${greeting}\n\n${intro}\n\n${url}\n\n${expiry}\n${footnote}\n`,
    }
  }

  const subject = 'Réinitialise ton mot de passe — Capitule'
  const greeting = `Bonjour ${safeName},`
  const intro =
    'Une demande de réinitialisation de mot de passe a été effectuée pour ton compte Capitule. Clique sur le bouton ci-dessous pour en choisir un nouveau.'
  const ctaLabel = 'Choisir un nouveau mot de passe'
  const expiry = 'Ce lien est valable pendant 1 heure et à usage unique.'
  const footnote =
    'Si tu n’es pas à l’origine de cette demande, ignore simplement cet e-mail : ton mot de passe reste inchangé.'
  const fallback = 'Si le bouton ne fonctionne pas, copie ce lien dans ton navigateur :'
  return {
    subject,
    html: renderLayout({
      language,
      heading: 'Réinitialise ton mot de passe',
      greeting,
      intro,
      ctaLabel,
      url,
      expiry,
      footnote,
      fallback,
    }),
    text: `${greeting}\n\n${intro}\n\n${url}\n\n${expiry}\n${footnote}\n`,
  }
}
