import { createRemoteJWKSet, jwtVerify } from 'jose';

const keys = createRemoteJWKSet(
  new URL('https://www.googleapis.com/oauth2/v3/certs'),
);

/** The verified email inside a Google ID token, or null. */
export async function googleEmail(credential: string): Promise<string | null> {
  const audience = process.env.GOOGLE_CLIENT_ID;
  // Without an audience check a token issued to any other app would pass.
  if (!audience) return null;
  try {
    const { payload } = await jwtVerify(credential, keys, {
      issuer: ['https://accounts.google.com', 'accounts.google.com'],
      audience,
    });
    return payload.email_verified === true && typeof payload.email === 'string'
      ? payload.email
      : null;
  } catch {
    return null;
  }
}
