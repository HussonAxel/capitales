import { Context, Effect, Layer, Redacted } from 'effect'
import { AppConfig } from './config.ts'

export interface EmailMessage {
  readonly to: string
  readonly subject: string
  readonly html: string
  readonly text: string
}

export type EmailSender = (message: EmailMessage) => Promise<void>

export class EmailSendError extends Error {
  readonly _tag = 'EmailSendError'
  constructor(message: string) {
    super(message)
    this.name = 'EmailSendError'
  }
}

export interface EmailHandle {
  readonly enabled: boolean
  readonly send: (message: EmailMessage) => Effect.Effect<void, EmailSendError>
}

export class EmailService extends Context.Service<EmailService, EmailHandle>()(
  'Meridien/EmailService',
) {}

const RESEND_ENDPOINT = 'https://api.resend.com/emails'

export function createResendSender(
  apiKey: string,
  from: string,
  fetchImpl: typeof fetch = fetch,
): EmailSender {
  return async (message) => {
    const response = await fetchImpl(RESEND_ENDPOINT, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${apiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [message.to],
        subject: message.subject,
        html: message.html,
        text: message.text,
      }),
      signal: AbortSignal.timeout(10_000),
    })

    if (!response.ok) {
      throw new EmailSendError(`Échec de l’envoi d’e-mail (HTTP ${response.status}).`)
    }
  }
}

export const makeEmailServiceLayer = (customSender?: EmailSender) =>
  Layer.effect(
    EmailService,
    Effect.gen(function* () {
      const config = yield* AppConfig
      const sender =
        customSender ??
        (config.resendApiKey
          ? createResendSender(Redacted.value(config.resendApiKey), config.emailFrom)
          : null)

      if (!sender) {
        return EmailService.of({
          enabled: false,
          send: () => Effect.fail(new EmailSendError('Service d’envoi d’e-mail non configuré.')),
        })
      }

      return EmailService.of({
        enabled: true,
        send: (message) =>
          Effect.tryPromise({
            try: () => sender(message),
            catch: (error) =>
              error instanceof EmailSendError
                ? error
                : new EmailSendError('Impossible d’envoyer l’e-mail.'),
          }).pipe(
            Effect.tapError((error) =>
              Effect.logWarning(`Envoi d’e-mail refusé : ${error.message}`),
            ),
          ),
      })
    }),
  )
