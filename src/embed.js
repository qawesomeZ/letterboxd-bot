import { EmbedBuilder } from "discord.js";

const LETTERBOXD_COLOR = 0x00c030;

export function buildReviewEmbed(review, discordTag, lbHandle, useDiscordName = false) {
  const displayName = useDiscordName ? discordTag : lbHandle;

  const title = review.filmYear
    ? `${review.filmTitle} (${review.filmYear})`
    : review.filmTitle;

  const embed = new EmbedBuilder()
    .setColor(LETTERBOXD_COLOR)
    .setAuthor({
      name: displayName,
      url: `https://letterboxd.com/${lbHandle}/`,
      iconURL: "https://a.ltrbxd.com/logos/letterboxd-mac-icon.png",
    })
    .setTitle(title)
    .setURL(review.url)
    .setTimestamp(review.pubDate);

  const metaParts = [];
  if (review.rating) metaParts.push(review.rating);
  if (review.rewatch) metaParts.push("🔁 Rewatch");
  if (metaParts.length) embed.addFields({ name: "\u200b", value: metaParts.join("  ·  ") });

  if (review.reviewText) {
    const truncated =
      review.reviewText.length > 1800
        ? review.reviewText.slice(0, 1797) + "…"
        : review.reviewText;
    embed.setDescription(truncated);
  }

  if (review.thumbnail) embed.setThumbnail(review.thumbnail);

  embed.setFooter({ text: "Letterboxd" });

  return embed;
}
