// Runs after Netlify verifies a form submission; BotGhost secret stays on the server.
export default {
  async formSubmitted(event) {
    const data = event.data || {};
    // Only forward the portfolio rating form.
    if (data["form-name"] !== "portfolio-rating") return;

    const rating = Number(data.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) return;
    const feedback = String(data.feedback || "No written feedback").slice(0, 700);

    const webhookUrl = process.env.BOTGHOST_WEBHOOK_URL;
    const apiKey = process.env.BOTGHOST_API_KEY;
    if (!webhookUrl || !apiKey) {
      console.error("Set BOTGHOST_WEBHOOK_URL and BOTGHOST_API_KEY in Netlify environment variables.");
      return;
    }

    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { Authorization: apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        variables: [
          { name: "Rating", variable: "{rating}", value: String(rating) },
          { name: "Feedback", variable: "{feedback}", value: feedback },
        ],
      }),
    });
    if (!response.ok) {
      const details = (await response.text().catch(() => "")).slice(0, 300);
      console.error(`BotGhost webhook request failed: ${response.status} ${details}`);
      return;
    }
    console.log(`Forwarded ${rating}-star portfolio rating to BotGhost.`);
  },
};
