import "dotenv/config";
import { Client, GatewayIntentBits, Events } from "discord.js";
import {
  upsertUser, removeUser, getUser, getUsersForGuild,
  setGuildChannel, getGuildChannel, setGuildEnabled, setDisplayName,
} from "./db.js";
import { fetchReviews } from "./letterboxd.js";
import { startPoller } from "./poller.js";

const {
  DISCORD_TOKEN,
  DISCORD_CLIENT_ID,
  POLL_INTERVAL_MINUTES = "1440",
} = process.env;

if (!DISCORD_TOKEN || !DISCORD_CLIENT_ID) {
  console.error("Missing DISCORD_TOKEN or DISCORD_CLIENT_ID in .env");
  process.exit(1);
}

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once(Events.ClientReady, (c) => {
  console.log(`✅ Logged in as ${c.user.tag}`);
  startPoller(client, parseInt(POLL_INTERVAL_MINUTES, 10));
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  const { commandName, user, guildId } = interaction;

  if (!guildId) {
    return interaction.reply({ content: "This bot only works inside a server.", ephemeral: true });
  }

  const reply = (content) => interaction.reply({ content, ephemeral: true });

  // ── /lb-setchannel ───────────────────────────────────────────────────────────
  if (commandName === "lb-setchannel") {
    setGuildChannel(guildId, interaction.channelId);
    return reply(`✅ Done! Letterboxd reviews will be posted in <#${interaction.channelId}>.`);
  }

  // ── /lb-pause ────────────────────────────────────────────────────────────────
  if (commandName === "lb-pause") {
    const ok = setGuildEnabled(guildId, false);
    if (!ok) return reply("⚠️ This server hasn't been set up yet. Run `/lb-setchannel` first.");
    return reply("⏸️ Review posting is paused. Run `/lb-resume` to turn it back on.");
  }

  // ── /lb-resume ───────────────────────────────────────────────────────────────
  if (commandName === "lb-resume") {
    const ok = setGuildEnabled(guildId, true);
    if (!ok) return reply("⚠️ This server hasn't been set up yet. Run `/lb-setchannel` first.");
    return reply("▶️ Review posting is resumed.");
  }

  // ── /lb-join ─────────────────────────────────────────────────────────────────
  if (commandName === "lb-join") {
    const channelId = getGuildChannel(guildId);
    if (!channelId) {
      return reply("⚠️ No reviews channel has been set up yet. Ask an admin to run `/lb-setchannel` first.");
    }

    const handle = interaction.options.getString("handle", true).trim().toLowerCase();

    if (!/^[a-z0-9_-]{1,50}$/.test(handle)) {
      return reply("❌ That doesn't look like a valid Letterboxd handle. Use only letters, numbers, `-` and `_`.");
    }

    await interaction.deferReply({ ephemeral: true });

    try {
      await fetchReviews(handle);
    } catch (err) {
      if (err.message.includes("not found")) {
        return interaction.editReply(`❌ No Letterboxd profile found for **${handle}**. Double-check the username.`);
      }
      return interaction.editReply("⚠️ Couldn't reach Letterboxd right now. Try again in a moment.");
    }

    // Preserve existing display name preference if they're re-joining
    const existing = getUser(user.id, guildId);
    upsertUser(user.id, user.username, handle, guildId, existing?.useDiscordName ?? false);

    return interaction.editReply(
      `✅ Linked! Your Letterboxd account **[${handle}](https://letterboxd.com/${handle}/)** is now connected.\n` +
      `New reviews you post there will appear in <#${channelId}>.\n` +
      `Use \`/lb-displayname\` to choose whether your Discord or Letterboxd username shows on reviews.`
    );
  }

  // ── /lb-leave ────────────────────────────────────────────────────────────────
  if (commandName === "lb-leave") {
    const removed = removeUser(user.id, guildId);
    if (!removed) return reply("You're not currently opted in. Use `/lb-join` to sign up.");
    return reply("✅ Done — your reviews won't be posted in this server anymore.");
  }

  // ── /lb-displayname ──────────────────────────────────────────────────────────
  if (commandName === "lb-displayname") {
    const existing = getUser(user.id, guildId);
    if (!existing) return reply("You're not opted in yet. Use `/lb-join` first.");

    const style = interaction.options.getString("style", true);
    const useDiscordName = style === "discord";
    setDisplayName(user.id, guildId, useDiscordName);

    const label = useDiscordName ? `your Discord username (**${user.username}**)` : `your Letterboxd handle (**${existing.lbHandle}**)`;
    return reply(`✅ Your reviews will now show ${label}.`);
  }

  // ── /lb-status ───────────────────────────────────────────────────────────────
  if (commandName === "lb-status") {
    const row = getUser(user.id, guildId);
    if (!row) return reply("You're not opted in. Use `/lb-join <handle>` to link your account.");
    const nameStyle = row.useDiscordName ? "Discord username" : "Letterboxd handle";
    return reply(
      `You're opted in as **[${row.lbHandle}](https://letterboxd.com/${row.lbHandle}/)** on Letterboxd.\n` +
      `Reviews show your **${nameStyle}**.`
    );
  }

  // ── /lb-list ─────────────────────────────────────────────────────────────────
  if (commandName === "lb-list") {
    const users = getUsersForGuild(guildId);
    if (users.length === 0) return reply("No one is opted in yet. Use `/lb-join` to be the first!");
    const lines = users.map(
      (u) => `• **${u.discordTag}** → [${u.lbHandle}](https://letterboxd.com/${u.lbHandle}/)`
    );
    return reply(`**Opted-in members (${users.length}):**\n${lines.join("\n")}`);
  }
});

client.login(DISCORD_TOKEN);
