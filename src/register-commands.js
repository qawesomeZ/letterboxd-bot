/**
 * Run this ONCE to register slash commands with Discord:
 *   node src/register-commands.js
 *
 * Re-run whenever you add or change a command.
 */

import "dotenv/config";
import { REST, Routes } from "discord.js";
import { commands } from "./commands.js";

const { DISCORD_TOKEN, DISCORD_CLIENT_ID } = process.env;

if (!DISCORD_TOKEN || !DISCORD_CLIENT_ID) {
  console.error("Missing DISCORD_TOKEN or DISCORD_CLIENT_ID in .env");
  process.exit(1);
}

const rest = new REST({ version: "10" }).setToken(DISCORD_TOKEN);

console.log("Registering slash commands globally…");

try {
  await rest.put(Routes.applicationCommands(DISCORD_CLIENT_ID), {
    body: commands,
  });
  console.log("✅ Commands registered successfully.");
} catch (err) {
  console.error("Failed to register commands:", err);
  process.exit(1);
}
