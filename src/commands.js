import { SlashCommandBuilder, PermissionFlagsBits } from "discord.js";

export const commands = [
  new SlashCommandBuilder()
    .setName("lb-join")
    .setDescription("Link your Letterboxd account so your reviews get posted in this server")
    .addStringOption((opt) =>
      opt
        .setName("handle")
        .setDescription("Your Letterboxd username (e.g. scorsese)")
        .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("lb-leave")
    .setDescription("Stop posting your Letterboxd reviews in this server"),

  new SlashCommandBuilder()
    .setName("lb-status")
    .setDescription("Check which Letterboxd account is linked to you in this server"),

  new SlashCommandBuilder()
    .setName("lb-list")
    .setDescription("Show all opted-in members and their Letterboxd handles"),

  new SlashCommandBuilder()
    .setName("lb-displayname")
    .setDescription("Switch between showing your Discord or Letterboxd username on reviews")
    .addStringOption((opt) =>
      opt
        .setName("style")
        .setDescription("Which name to show on your reviews")
        .setRequired(true)
        .addChoices(
          { name: "Letterboxd username", value: "letterboxd" },
          { name: "Discord username", value: "discord" }
        )
    ),

  new SlashCommandBuilder()
    .setName("lb-setchannel")
    .setDescription("Set the channel where Letterboxd reviews will be posted (admin only)")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  new SlashCommandBuilder()
    .setName("lb-pause")
    .setDescription("Pause posting reviews in this server without removing members (admin only)")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  new SlashCommandBuilder()
    .setName("lb-resume")
    .setDescription("Resume posting reviews in this server (admin only)")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

].map((cmd) => cmd.toJSON());
