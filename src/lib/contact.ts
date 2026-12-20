// Correo que recibe los comentarios y aparece en los textos legales. Queda público en la web.
export const CONTACT_EMAIL = '';

/** Envía un comentario con FormSubmit (la primera vez manda un correo para activar la dirección). */
export async function sendFeedback(data: { email: string; category: string; message: string }): Promise<boolean> {
  if (!CONTACT_EMAIL) return false;
  try {
    const res = await fetch(`https://formsubmit.co/ajax/${CONTACT_EMAIL}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ ...data, _subject: `GeoPattern: ${data.category}` }),
    });
    const body = await res.json();
    return res.ok && String(body.success) === 'true';
  } catch {
    return false;
  }
}
