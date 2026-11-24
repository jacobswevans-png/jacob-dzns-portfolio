
export default {
  async formSubmitted(event) {
    const data = event.data || {};

    // Only forward portfolio rating submissions.
    if (
      data["form-name"] &&
      data["form-name"] !== "portfolio-rating"
    ) {
      return;
    }

    const rating = Number(data.rating);

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return;
    }

    const feedback = String(
      data.feedback ??
      data["optional-feedback"] ??
      data["optional feedback"] ??
      "No written feedback"
    ).slice(0, 700);

    const webhookUrl = process.env.DISCORD_WEBHOOK_URL;

    if (!webhookUrl) {
      console.error("DISCORD_WEBHOOK_URL is missing");
      return;
    }

    const stars = "⭐".repeat(rating);

    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        embeds: [{
          title: "⭐ New Portfolio Rating!",
          color: 5793266,
          fields: [
            {
              name: "Rating",
              value: `${stars} (${rating}/5)`
            },
            {
              name: "Feedback",
              value: feedback || "No written feedback"
            }
          ],
          footer: {
            text: "Jacob_dzns Portfolio Ratings"
          },
          timestamp: new Date().toISOString()
        }],
        allowed_mentions: { parse: [] }
      })
    });

    if (!response.ok) {
      console.error(
        `Discord webhook failed: ${response.status}`
      );
    }
  }
};
