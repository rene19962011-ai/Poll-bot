const {
  SlashCommandBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("setup-menu")
    .setDescription("Öffnet das Admin Menü"),

  async execute(interaction) {

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("poll_create")
        .setLabel("➕ Poll erstellen")
        .setStyle(ButtonStyle.Success),

      new ButtonBuilder()
        .setCustomId("poll_list")
        .setLabel("📋 Polls anzeigen")
        .setStyle(ButtonStyle.Primary),

      new ButtonBuilder()
        .setCustomId("poll_delete")
        .setLabel("🗑 Poll löschen")
        .setStyle(ButtonStyle.Danger)
    );

    await interaction.reply({
      content: "📊 **Poll Bot Admin Menü**\n\nWähle aus:",
      components: [row],
      ephemeral: true
    });
  }
};