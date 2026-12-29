
const PLANS = {
  inicial: { name: "Plan Inicial", price: "500.00" },
  profesional: { name: "Plan Profesional", price: "1000.00" },
  empresarial: { name: "Plan Empresarial", price: "2000.00" },
  premium: { name: "Plan Premium", price: "3500.00" },
  corporativo: { name: "Plan Corporativo", price: "5000.00" }
};

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método no permitido" });
  }

  const plan = PLANS[req.body?.plan];

  if (!plan) {
    return res.status(400).json({ error: "Plan no válido" });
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

    const orderResponse = await fetch(
      "https://api-m.paypal.com/v2/checkout/orders",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          intent: "CAPTURE",
          purchase_units: [{
            description: plan.name,
            amount: {
              currency_code: "USD",
              value: plan.price
            }
          }]
        })
      }
    );

    const order = await orderResponse.json();

    if (!orderResponse.ok) {
      throw new Error("No se pudo crear la orden");
    }

    return res.status(200).json({
      id: order.id
    });

  } catch (error) {
    return res.status(500).json({
      error: error.message
    });
  }
}
