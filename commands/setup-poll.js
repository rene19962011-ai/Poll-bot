const { SlashCommandBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName("setup-poll")
        .setDescription("Automatische Umfrage erstellen")
        .addStringOption(o =>
            o.setName("frage")
             .setDescription("Gib die Frage ein")
             .setRequired(true)
        )
        .addStringOption(o =>
            o.setName("antworten")
             .setDescription("Gib die Antworten ein (durch Kommas getrennt)")
             .setRequired(true)
        )
        .addStringOption(o =>
            o.setName("zeit")
             .setDescription("Wie lange soll die Umfrage laufen?")
             .setRequired(true)
        )
        .addChannelOption(o => 
            o.setName("channels")
             .setDescription("Wähle einen Kanal (max. 6)")
             .setRequired(true)
        ),

    async execute(interaction) {
        const frage = interaction.options.getString("frage");
        const antworten = interaction.options.getString("antworten");
        const zeit = interaction.options.getString("zeit");
        const channel = interaction.options.getChannel("channels");

        db.run(
            `
            INSERT INTO polls (question, answers, channels, cron, active)
            VALUES (?, ?, ?, ?, 1)
            `,
            [frage, antworten, channel.id, zeit]
        );

        await interaction.reply("Poll gespeichert ✅");
    }
};