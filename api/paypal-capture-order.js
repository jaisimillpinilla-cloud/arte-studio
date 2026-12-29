
const PAYPAL_API = "https://api-m.sandbox.paypal.com";

const ALLOWED_AMOUNTS = ["500.00", "1000.00", "2000.00", "3500.00", "5000.00"];

async function getAccessToken() {
  const clientId = process.env.PAYPAL_CLIENT_ID_SANDBOX;
  const secret = process.env.PAYPAL_CLIENT_SECRET_SANDBOX;

  if (!clientId || !secret) {
    throw new Error("Faltan las credenciales Sandbox de PayPal en Vercel.");
  }

  const auth = Buffer.from(`${clientId}:${secret}`).toString("base64");

  const response = await fetch(`${PAYPAL_API}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: "grant_type=client_credentials"
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error_description || "No se pudo autenticar con PayPal.");
  }

  return data.access_token;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método no permitido." });
  }

  try {
    const { orderID } = req.body || {};

    if (!orderID || typeof orderID !== "string") {
      return res.status(400).json({ error: "Falta el ID de la orden." });
    }

    const accessToken = await getAccessToken();

    // Consultar la orden antes de capturarla.
    const orderResponse = await fetch(
      `${PAYPAL_API}/v2/checkout/orders/${encodeURIComponent(orderID)}`,
      {
        headers: { Authorization: `Bearer ${accessToken}` }
      }
    );

    const order = await orderResponse.json();

    if (!orderResponse.ok) {
      return res.status(400).json({
        error: order.message || "No se pudo consultar la orden."
      });
    }

    const purchaseUnits = order.purchase_units || [];
    const amount = purchaseUnits[0]?.amount;

    if (
      order.status !== "APPROVED" ||
      purchaseUnits.length !== 1 ||
      amount?.currency_code !== "USD" ||
      !ALLOWED_AMOUNTS.includes(amount?.value)
    ) {
      return res.status(400).json({
        error: "La orden no está aprobada o sus datos no son válidos."
      });
    }

    // Capturar el pago de prueba.
    const captureResponse = await fetch(
      `${PAYPAL_API}/v2/checkout/orders/${encodeURIComponent(orderID)}/capture`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json"
        }
      }
    );

    const capture = await captureResponse.json();

    if (!captureResponse.ok) {
      return res.status(400).json({
        error: capture.message || "No se pudo capturar el pago."
      });
    }

    if (capture.status !== "COMPLETED") {
      return res.status(400).json({
        error: "PayPal no confirmó el pago.",
        status: capture.status
      });
    }

    return res.status(200).json({
      status: "COMPLETED",
      message: "Pago de prueba confirmado correctamente."
    });

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
