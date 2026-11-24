
export default {
  async formSubmitted(event) {
    const data = event.data || {};

    // Process only portfolio rating submissions.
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
      "No written feedback provided."
    ).slice(0, 700).trim() || "No written feedback provided.";

    const webhookUrl = process.env.DISCORD_WEBHOOK_URL;

    if (!webhookUrl) {
      console.error("DISCORD_WEBHOOK_URL is missing.");
      return;
    }

    const stars =
      "★".repeat(rating) + "☆".repeat(5 - rating);
const discordUsername = String(
  data.discord_username ?? "Not provided"
).trim().slice(0, 100) || "Not provided";
    const payload = {
  content: "<@1336235437856919616>",
  allowed_mentions: {
    users: ["1336235437856919616"]
  },
  embeds: [
        {
          title: "New Portfolio Review",
          description:
            "A new review has been submitted through the Jacob_dzns portfolio website.",
          color: 5793266,
          fields: [
{
  name: "DISCORD USERNAME",
  value: "```ansi\n\u001b[0;32m" +
    discordUsername.replace(/[\x00-\x1F\x7F]/g, "") +
    "\u001b[0m\n```",
  inline: false
},

  {
    name: "OVERALL RATING",
    value: `${stars}  ${rating}/5`,
    inline: false
  },
            {
              name: "REVIEW FEEDBACK",
              value: feedback,
              inline: false
            }
          ],
          footer: {
            text: "Jacob_dzns • Portfolio Reviews"
          },
          timestamp: new Date().toISOString()
        }
      ]
    };

    try {
      const response = await fetch(webhookUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        console.error(
          `Discord webhook failed: ${response.status}`
        );
      }
    } catch (error) {
      console.error(
        "Failed to send Discord notification:",
        error
      );
    }
  }
};
