import type { Messages } from '../../i18n/fr'

export type AccountError = keyof Messages['account']['errors']

export function mapAuthError(code: string | undefined, message: string | undefined): AccountError {
  switch (code) {
    case 'INVALID_EMAIL_OR_PASSWORD':
    case 'INVALID_PASSWORD':
      return 'credentials'
    case 'USER_ALREADY_EXISTS':
    case 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL':
      return 'exists'
    case 'PASSWORD_TOO_SHORT':
      return 'passwordShort'
    case 'PASSWORD_TOO_LONG':
      return 'passwordLong'
    case 'INVALID_EMAIL':
      return 'emailInvalid'
    case 'EMAIL_NOT_VERIFIED':
      return 'emailNotVerified'
    case 'INVALID_TOKEN':
      return 'tokenInvalid'
    case 'TOKEN_EXPIRED':
      return 'tokenExpired'
    case 'VERIFICATION_EMAIL_NOT_ENABLED':
      return 'emailDisabled'
    case 'TOO_MANY_REQUESTS':
      return 'tooMany'
    default:
      return message?.toLowerCase().includes('fetch') ? 'unreachable' : 'unknown'
  }
}
