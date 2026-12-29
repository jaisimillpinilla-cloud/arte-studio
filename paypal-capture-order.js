
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método no permitido" });
  }

  const orderId = req.body?.orderID;

  if (!orderId || typeof orderId !== "string") {
    return res.status(400).json({ error: "Orden no válida" });
  }

  const clientId = process.env.PAYPAL_CLIENT_ID;
  const secret = process.env.PAYPAL_CLIENT_SECRET;

  if (!clientId || !secret) {
    return res.status(500).json({ error: "Faltan credenciales PayPal" });
  }

  try {
    const credentials = Buffer.from(
      `${clientId}:${secret}`
    ).toString("base64");

    const tokenResponse = await fetch(
      "https://api-m.paypal.com/v1/oauth2/token",
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${credentials}`,
          "Content-Type": "application/x-www-form-urlencoded"
        },
        body: "grant_type=client_credentials"
      }
    );

    const tokenData = await tokenResponse.json();

    if (!tokenResponse.ok) {
      throw new Error("Error de autenticación PayPal");
    }

    const captureResponse = await fetch(
      `https://api-m.paypal.com/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          "Content-Type": "application/json"
        }
      }
    );

    const capture = await captureResponse.json();

    if (!captureResponse.ok) {
      throw new Error("No se pudo confirmar el pago");
    }

    if (capture.status !== "COMPLETED") {
      return res.status(400).json({
        error: "El pago todavía no está completado"
      });
    }

    return res.status(200).json({
      status: "COMPLETED",
      message: "Pago confirmado correctamente"
    });

  } catch (error) {
    return res.status(500).json({
      error: error.message
    });
  }
}
