export const CONTACT_EMAIL = 'apextraillab@163.com';
export const CONTACT_ENDPOINT = `https://formsubmit.co/ajax/${CONTACT_EMAIL}`;

export function validateInquiry(email, message) {
  if (typeof email !== 'string' || typeof message !== 'string') return null;
  email = email.trim(); message = message.trim();
  if (!email || email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  if (!message || message.length > 4000) return null;
  return { email, message };
}

export async function submitInquiry({ email, message, honey = '' }, transport = fetch) {
  const inquiry = validateInquiry(email, message);
  if (!inquiry || honey) return { status: 'invalid' };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);
  try {
    const response = await transport(CONTACT_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      credentials: 'omit',
      signal: controller.signal,
      body: JSON.stringify({ ...inquiry, _subject: 'ApexTrail Lab — 合作咨询 / Collaboration inquiry', _template: 'table', _honey: '' })
    });
    const data = await response.json();
    const message = typeof data.message === 'string' ? data.message : '';
    // Confirmation is separate from delivery: the service may accept a first
    // submission but require the mailbox owner to activate this form.
    if (/activat|confirm.{0,30}(email|form)|verify.{0,30}email/i.test(message)) {
      return { status: 'activation' };
    }
    if (!response.ok || ![true, 'true'].includes(data.success)) return { status: 'error' };
    return { status: 'submitted' };
  } catch (error) {
    return { status: error.name === 'AbortError' ? 'timeout' : 'error' };
  } finally {
    clearTimeout(timeout);
  }
}
