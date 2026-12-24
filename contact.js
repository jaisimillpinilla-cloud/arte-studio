export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Método no permitido.' });
  }

  const { name, email, service, requestType, budget, message } = req.body || {};
  if (!name || !email || !service || !message ||
      typeof name !== 'string' || typeof email !== 'string' ||
      typeof service !== 'string' || typeof message !== 'string' ||
      name.length > 120 || email.length > 254 || service.length > 160 || (requestType && (typeof requestType !== 'string' || requestType.length > 80)) || (budget && (typeof budget !== 'string' || budget.length > 80)) || message.length > 5000 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Revisa los datos del formulario e inténtalo de nuevo.' });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'El servicio de correo aún no está configurado.' });

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: 'Arte Studio <onboarding@resend.dev>',
        to: ['arteystudio1@gmail.com'],
        reply_to: email,
        subject: `Arte Studio — ${requestType || 'Nueva consulta'}: ${service}`,
        text: `Nombre: ${name}\nCorreo: ${email}\nServicio: ${service}\nTipo de solicitud: ${requestType || 'No especificado'}\nPrecio base / presupuesto: ${budget || 'No especificado'}\n\nDetalles del proyecto:\n${message}`
      })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error('Resend error:', data);
      return res.status(502).json({ error: 'Resend no pudo enviar el correo. Revisa la configuración del dominio y destinatario.' });
    }
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error('Contact function error:', error);
    return res.status(500).json({ error: 'Error interno al enviar la consulta.' });
  }
}
