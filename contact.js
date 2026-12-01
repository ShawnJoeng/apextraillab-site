export const CONTACT_EMAIL = 'apextraillab@163.com';
export const CONTACT_ENDPOINT = `https://formsubmit.co/ajax/${CONTACT_EMAIL}`;

export function validateInquiry(email, message) {
  if (typeof email !== 'string' || typeof message !== 'string') return null;
  email = email.trim(); message = message.trim();
  if (!email || email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  if (!message || message.length > 4000) return null;
  return { email, message };
}

// FormSubmit often takes about a minute to answer even though delivery succeeds,
// so the visitor is thanked as soon as the request is sent. keepalive lets it
// finish after the page closes; a url-encoded body avoids a CORS preflight.
export function submitInquiry({ email, message, honey = '' }, transport = fetch) {
  const inquiry = validateInquiry(email, message);
  if (!inquiry || honey) return { status: 'invalid' };
  const body = new URLSearchParams({ ...inquiry, _subject: 'ApexTrail Lab — 合作咨询 / Collaboration inquiry', _template: 'table', _honey: '' });
  Promise.resolve()
    .then(() => transport(CONTACT_ENDPOINT, { method: 'POST', headers: { Accept: 'application/json' }, credentials: 'omit', keepalive: true, body }))
    .catch(() => {});
  return { status: 'submitted' };
}
