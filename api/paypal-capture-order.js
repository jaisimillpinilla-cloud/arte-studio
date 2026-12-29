
const PAYPAL_API = "https://api-m.paypal.com";

const PLANS = {
  inicial: { name: "Plan Inicial", price: "500.00" },
  profesional: { name: "Plan Profesional", price: "1000.00" },
  empresarial: { name: "Plan Empresarial", price: "2000.00" },
  premium: { name: "Plan Premium", price: "3500.00" },
  corporativo: { name: "Plan Corporativo", price: "5000.00" }
};

async function getAccessToken() {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const secret = process.env.PAYPAL_CLIENT_SECRET;

  if (!clientId || !secret) {
    throw new Error("Faltan las credenciales Live de PayPal.");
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
    throw new Error(data.error_description || "Error de autenticación PayPal.");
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

    const orderResponse = await fetch(
      `${PAYPAL_API}/v2/checkout/orders/${encodeURIComponent(orderID)}`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      }
    );

    const order = await orderResponse.json();

    if (!orderResponse.ok) {
      return res.status(400).json({
        error: order.message || "No se pudo consultar la orden."
      });
    }

    const units = order.purchase_units || [];
    const unit = units[0];
    const amount = unit?.amount;

    const validPlan = Object.values(PLANS).some(plan =>
      plan.name === unit?.description &&
      plan.price === amount?.value
    );

    if (
      order.status !== "APPROVED" ||
      units.length !== 1 ||
      amount?.currency_code !== "USD" ||
      !validPlan
    ) {
      return res.status(400).json({
        error: "La orden no está aprobada o sus datos no son válidos."
      });
    }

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

    if (!captureResponse.ok || capture.status !== "COMPLETED") {
      return res.status(400).json({
        error: capture.message || "No se pudo confirmar el pago."
      });
    }

    const captureDetails =
      capture.purchase_units?.[0]?.payments?.captures?.[0];

    if (
      captureDetails?.status !== "COMPLETED" ||
      captureDetails?.amount?.currency_code !== "USD" ||
      captureDetails?.amount?.value !== amount.value
    ) {
      return res.status(400).json({
        error: "No se pudo verificar la captura del pago."
      });
    }

    return res.status(200).json({
      status: "COMPLETED",
      message: "Pago confirmado correctamente.",
      captureID: captureDetails.id
    });

  } catch (error) {
    console.error("PayPal capture order:", error);
    return res.status(500).json({
      error: "No se pudo confirmar el pago."
    });
  }
}
