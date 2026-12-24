
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  const {
    name,
    email,
    country,
    service,
    budget,
    contract,
    description
  } = req.body || {};

  if (!name || !email || !country || !service ||
      !budget || !contract || !description) {
    return res.status(400).json({
      error: "Please complete all required fields."
    });
  }

  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      error: "Email service is not configured."
    });
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: "Arte Studio <onboarding@resend.dev>",
        to: ["arteystudio1@gmail.com"],
        reply_to: email,
        subject: `New project request - ${service}`,
        text: `
NEW PROJECT REQUEST - ARTE STUDIO

Name: ${name}
Email: ${email}
Country: ${country}
Service: ${service}
Budget: ${budget}
Contract: ${contract}

Project Description:
${description}
        `
      })
    });

    const result = await response.json();

    if (!response.ok) {
      return res.status(500).json({
        error: result.message || "Email delivery failed."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Request sent successfully."
    });

  } catch (error) {
    return res.status(500).json({
      error: "An error occurred while sending your request."
    });
  }
}
