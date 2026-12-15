const RESEND_URL = "https://api.resend.com/emails";

export interface SendEmailInput {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface SendEmailResult {
  ok: boolean;
  reason: string;
}

/**
 * Envoie un email via Resend, en appelant directement l'API Resend.
 * La clé reste côté serveur : RESEND_API_KEY (et RESEND_FROM pour l'expéditeur).
 */
export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) return { ok: false, reason: "cle_absente" };

  const from = process.env.RESEND_FROM?.trim() || "ETHAN <onboarding@resend.dev>";

  try {
    const response = await fetch(RESEND_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        text: input.text,
        html: input.html,
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      console.error(`Resend request failed [${response.status}]: ${body.slice(0, 500)}`);
      return { ok: false, reason: `resend_${response.status}` };
    }

    return { ok: true, reason: "envoye" };
  } catch (error) {
    console.error("Resend request threw:", error);
    return { ok: false, reason: "reseau" };
  }
}
