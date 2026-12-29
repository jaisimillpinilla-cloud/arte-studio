
const PLANS = {
  inicial: { name: "Plan Inicial", price: "500.00" },
  profesional: { name: "Plan Profesional", price: "1000.00" },
  empresarial: { name: "Plan Empresarial", price: "2000.00" },
  premium: { name: "Plan Premium", price: "3500.00" },
  corporativo: { name: "Plan Corporativo", price: "5000.00" }
};

const PAYPAL_API = "https://api-m.sandbox.paypal.com";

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
    const { plan } = req.body || {};
    const selectedPlan = PLANS[plan];

    if (!selectedPlan) {
      return res.status(400).json({ error: "Plan no válido." });
    }

    const accessToken = await getAccessToken();

    const response = await fetch(`${PAYPAL_API}/v2/checkout/orders`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        intent: "CAPTURE",
        purchase_units: [
          {
            description: selectedPlan.name,
            amount: {
              currency_code: "USD",
              value: selectedPlan.price
            }
          }
        ]
      })
    });

    const order = await response.json();

    if (!response.ok) {
      return res.status(400).json({
        error: order.message || "No se pudo crear la orden de prueba."
      });
    }

    return res.status(200).json({ id: order.id });

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
