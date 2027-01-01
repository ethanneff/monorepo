import { request, type Send } from './request.ts';

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const SCOPE = 'https://www.googleapis.com/auth/analytics.edit';
const MINUTES = 5;

const toBase64Url = (value: Uint8Array) =>
  btoa(String.fromCodePoint(...value))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');

const encode = (value: string) => new TextEncoder().encode(value);

const readKey = (pem: string) => {
  const text = pem.replaceAll(/-{5}[^-]+-{5}|\s/gu, '');
  return crypto.subtle.importKey(
    'pkcs8',
    Uint8Array.from(atob(text), (letter) => letter.codePointAt(0) ?? 0),
    { hash: 'SHA-256', name: 'RSASSA-PKCS1-v1_5' },
    false,
    ['sign'],
  );
};

/** Signs in as a service account, from the JSON key that Google gives for it. */
export const getGoogleToken = async (account: string, send: Send) => {
  const { client_email: email, private_key: key } = JSON.parse(account) as {
    client_email: string;
    private_key: string;
  };
  const issuedAt = Math.floor(Date.now() / 1000);
  const text = [
    { alg: 'RS256', typ: 'JWT' },
    {
      aud: TOKEN_URL,
      exp: issuedAt + MINUTES * 60,
      iat: issuedAt,
      iss: email,
      scope: SCOPE,
    },
  ]
    .map((part) => toBase64Url(encode(JSON.stringify(part))))
    .join('.');
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    await readKey(key),
    encode(text),
  );
  const response = await request(send, TOKEN_URL, {
    body: new URLSearchParams({
      assertion: `${text}.${toBase64Url(new Uint8Array(signature))}`,
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
    }).toString(),
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    method: 'POST',
  });
  const { access_token: token } = (await response.json()) as {
    access_token: string;
  };
  return token;
};
