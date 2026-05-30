import { getAllGuilds, getUsersForGuild, isGuildEnabled } from "./db.js";
import { fetchReviews, parseItem } from "./letterboxd.js";
import { buildReviewEmbed } from "./embed.js";

export function startPoller(client, intervalMinutes = 1440) {
  const intervalMs = intervalMinutes * 60 * 1000;

  console.log(`🔁 Poller started — checking every ${intervalMinutes} min`);

  poll(client, intervalMs);
  setInterval(() => poll(client, intervalMs), intervalMs);
}

async function poll(client, intervalMs) {
  const guilds = getAllGuilds().filter((g) => g.enabled);
  if (guilds.length === 0) return;

  console.log(`[poll] Checking ${guilds.length} active guild(s)…`);

  const cutoff = new Date(Date.now() - intervalMs);

  for (const { guildId, channelId } of guilds) {
    const users = getUsersForGuild(guildId);
    if (users.length === 0) continue;

    let channel;
    try {
      channel = await client.channels.fetch(channelId);
    } catch {
      console.warn(`[poll] Could not fetch channel ${channelId} for guild ${guildId} — skipping`);
      continue;
    }

    for (const user of users) {
      await checkUser(user, channel, cutoff);
      await sleep(1500);
    }
  }
}

async function checkUser(user, channel, cutoff) {
  let reviews;
  try {
    reviews = await fetchReviews(user.lbHandle);
  } catch (err) {
    console.warn(`[poll] Failed to fetch ${user.lbHandle}: ${err.message}`);
    return;
  }

  const fresh = reviews
    .filter((item) => new Date(item.pubDate) > cutoff)
    .sort((a, b) => new Date(a.pubDate) - new Date(b.pubDate));

  for (const rawItem of fresh) {
    const review = parseItem(rawItem);
    const embed = buildReviewEmbed(review, user.discordTag, user.lbHandle, user.useDiscordName);

    try {
      await channel.send({ embeds: [embed] });
      console.log(`[poll] Posted review by ${user.lbHandle}: "${review.filmTitle}"`);
    } catch (err) {
      console.error(`[poll] Failed to post review: ${err.message}`);
    }

    await sleep(500);
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
