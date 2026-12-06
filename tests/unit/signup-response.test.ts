import { describe, expect, it } from 'vitest';
import { claimSignupSubmission, interpretSignupResponse, signupErrorMessage } from '../../apps/web/lib/signupResponse';

describe('contrat client de création de compte', () => {
  it('reconnaît le succès explicite même si un intermédiaire transforme le statut HTTP', () => {
    expect(interpretSignupResponse(false, { ok: true, sessionEstablished: false, emailConfirmationRequired: true })).toEqual({
      kind: 'success',
      sessionEstablished: false,
      emailConfirmationRequired: true,
    });
  });

  it('reconnaît le succès HTTP 201 avec une session déjà vérifiée', () => {
    expect(interpretSignupResponse(true, { ok: true, sessionEstablished: true, emailConfirmationRequired: false })).toEqual({
      kind: 'success',
      sessionEstablished: true,
      emailConfirmationRequired: false,
    });
  });

  it('conserve le traitement d’une erreur Auth explicite', () => {
    expect(interpretSignupResponse(false, { error: 'ACCOUNT_ALREADY_EXISTS' })).toEqual({ kind: 'failure', errorCode: 'ACCOUNT_ALREADY_EXISTS' });
    expect(signupErrorMessage('ACCOUNT_ALREADY_EXISTS')).toContain('Essaie de te connecter');
  });

  it('ne prétend pas que le serveur a refusé quand l’issue est inconnue', () => {
    expect(interpretSignupResponse(false, {})).toEqual({ kind: 'failure', errorCode: undefined });
    expect(signupErrorMessage('AUTH_REQUEST_FAILED')).toContain('résultat de l’inscription n’a pas pu être confirmé');
    expect(signupErrorMessage('AUTH_REQUEST_FAILED')).not.toMatch(/refusé|impossible de créer/i);
  });

  it('signale une réponse 2xx sans enveloppe de succès comme incertaine', () => {
    expect(interpretSignupResponse(true, {})).toEqual({ kind: 'uncertain' });
  });

  it('bloque une seconde soumission tant que la première est en cours', () => {
    const lock = { current: false };
    expect(claimSignupSubmission(lock)).toBe(true);
    expect(claimSignupSubmission(lock)).toBe(false);
    lock.current = false;
    expect(claimSignupSubmission(lock)).toBe(true);
  });
});
