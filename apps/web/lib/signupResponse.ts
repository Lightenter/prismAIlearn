// Décrit les issues possibles du contrat JSON de création de compte.
export type SignupResponseOutcome =
  | { kind: 'success'; sessionEstablished: boolean; emailConfirmationRequired: boolean }
  | { kind: 'failure'; errorCode?: string }
  | { kind: 'uncertain' };

// Vérifie qu’une valeur JSON est un objet exploitable sans supposer sa forme.
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// Bloque synchroniquement une seconde soumission avant que React ne rende l’état pending.
export function claimSignupSubmission(lock: { current: boolean }): boolean {
  if (lock.current) return false;
  lock.current = true;
  return true;
}

// Interprète l’enveloppe du serveur avant le statut, qui peut être transformé par un intermédiaire.
export function interpretSignupResponse(responseOk: boolean, payload: unknown): SignupResponseOutcome {
  const result = isRecord(payload) ? payload : {};
  const sessionEstablished = result.sessionEstablished === true;
  const emailConfirmationRequired = result.emailConfirmationRequired === true;

  if (result.ok === true || sessionEstablished || emailConfirmationRequired) {
    return { kind: 'success', sessionEstablished, emailConfirmationRequired };
  }

  const errorCode = typeof result.error === 'string' ? result.error : undefined;
  if (errorCode || !responseOk) return { kind: 'failure', errorCode };
  return { kind: 'uncertain' };
}

// Traduit les erreurs déterministes et reste prudent quand l’état réel du compte est inconnu.
export function signupErrorMessage(errorCode?: string): string {
  if (errorCode === 'AUTH_NOT_CONFIGURED') return 'L’inscription est momentanément indisponible. Réessaie plus tard.';
  if (errorCode === 'ACCOUNT_ALREADY_EXISTS') return 'Un compte existe déjà avec cette adresse e-mail. Essaie de te connecter.';
  if (errorCode === 'INVALID_EMAIL') return 'Saisis une adresse e-mail valide.';
  if (errorCode === 'INVALID_REQUEST' || errorCode === 'PASSWORD_TOO_SHORT') return 'Vérifie les informations saisies et la longueur du mot de passe.';
  if (errorCode === 'SIGNUP_DISABLED') return 'Les inscriptions sont temporairement désactivées.';
  if (errorCode === 'AUTH_RATE_LIMITED') return 'Trop de tentatives. Réessaie dans quelques minutes.';
  if (errorCode === 'CAPTCHA_REQUIRED') return 'Une vérification anti-robot est requise.';
  return 'Le résultat de l’inscription n’a pas pu être confirmé. Essaie de te connecter avant de recommencer.';
}
