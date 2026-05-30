import { readFileSync, writeFileSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const STORE_PATH = join(__dirname, "../data.json");

function load() {
  if (!existsSync(STORE_PATH)) return { guilds: {}, users: {} };
  try {
    const raw = readFileSync(STORE_PATH, "utf8");
    const data = JSON.parse(raw);
    // Ensure expected top-level keys exist even if file is malformed
    data.guilds = data.guilds ?? {};
    data.users = data.users ?? {};
    return data;
  } catch {
    // If the file is corrupt, start fresh rather than crashing
    return { guilds: {}, users: {} };
  }
}

function save(data) {
  // Write to a temp file first, then rename — prevents corrupt data.json
  // if the process is killed mid-write
  const tmp = STORE_PATH + ".tmp";
  writeFileSync(tmp, JSON.stringify(data, null, 2));
  writeFileSync(STORE_PATH, readFileSync(tmp));
  try { import("fs").then(fs => fs.unlinkSync(tmp)); } catch {}
}

// ── Guild ops ─────────────────────────────────────────────────────────────────

export function setGuildChannel(guildId, channelId) {
  const data = load();
  data.guilds[guildId] = { ...data.guilds[guildId], channelId, enabled: true };
  save(data);
}

export function getGuildChannel(guildId) {
  return load().guilds[guildId]?.channelId ?? null;
}

export function isGuildEnabled(guildId) {
  const guild = load().guilds[guildId];
  // If no config exists yet, treat as disabled
  return guild?.enabled === true;
}

export function setGuildEnabled(guildId, enabled) {
  const data = load();
  if (!data.guilds[guildId]) return false;
  data.guilds[guildId].enabled = enabled;
  save(data);
  return true;
}

export function getAllGuilds() {
  const data = load();
  return Object.entries(data.guilds).map(([guildId, g]) => ({ guildId, ...g }));
}

// ── User ops ──────────────────────────────────────────────────────────────────

export function upsertUser(discordId, discordTag, lbHandle, guildId, useDiscordName = false) {
  const data = load();
  data.users[discordId] = data.users[discordId] ?? {};
  data.users[discordId][guildId] = {
    discordTag,
    lbHandle: lbHandle.toLowerCase(),
    useDiscordName,
  };
  save(data);
}

export function setDisplayName(discordId, guildId, useDiscordName) {
  const data = load();
  if (!data.users[discordId]?.[guildId]) return false;
  data.users[discordId][guildId].useDiscordName = useDiscordName;
  save(data);
  return true;
}

export function removeUser(discordId, guildId) {
  const data = load();
  if (!data.users[discordId]?.[guildId]) return false;
  delete data.users[discordId][guildId];
  if (Object.keys(data.users[discordId]).length === 0) delete data.users[discordId];
  save(data);
  return true;
}

export function getUser(discordId, guildId) {
  return load().users[discordId]?.[guildId] ?? null;
}

export function getUsersForGuild(guildId) {
  const data = load();
  return Object.entries(data.users)
    .filter(([, guilds]) => guilds[guildId])
    .map(([discordId, guilds]) => ({ discordId, ...guilds[guildId] }));
}
