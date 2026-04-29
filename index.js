const db = require("./database/db");
const scheduledJobs = [];
require('dotenv').config();
const {
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder
} = require("discord.js");
const fs = require("fs");
const { Client, GatewayIntentBits, Collection } = require("discord.js");

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

client.commands = new Collection();

const files = fs.readdirSync("./commands").filter(f => f.endsWith(".js"));

for (const file of files) {
  const command = require(`./commands/${file}`);
  client.commands.set(command.data.name, command);
}

client.once("clientReady", () => {
    console.log(`${client.user.tag} online`);
    // require("./scheduler/cron")(client);
});
client.on("interactionCreate", async interaction => {

  // Slash Commands
  if (interaction.isChatInputCommand()) {
    const command = client.commands.get(interaction.commandName);
    if (command) await command.execute(interaction);
    return;
  }

  // Buttons
  if (interaction.isButton()) {

    if (interaction.customId === "poll_create") {
     const channelInput = new TextInputBuilder()
  .setCustomId("channels")
  .setLabel("Channel IDs mit Komma trennen")
  .setStyle(TextInputStyle.Paragraph)
  .setRequired(true);
      const modal = new ModalBuilder()
        .setCustomId("poll_modal")
        .setTitle("📊 Poll erstellen");

      const frageInput = new TextInputBuilder()
        .setCustomId("frage")
        .setLabel("Frage")
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

      const antwortenInput = new TextInputBuilder()
        .setCustomId("antworten")
        .setLabel("Antworten mit Komma trennen")
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true);

      const zeitInput = new TextInputBuilder()
        .setCustomId("zeit")
        .setLabel("Zeit z.B. * * * * *")
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

      const roleInput = new TextInputBuilder()
        .setCustomId("role")
        .setLabel("Rolle ID (optional)")
        .setStyle(TextInputStyle.Short)
        .setRequired(false);

      modal.addComponents(
       new ActionRowBuilder().addComponents(frageInput),
       new ActionRowBuilder().addComponents(antwortenInput),
       new ActionRowBuilder().addComponents(zeitInput),
       new ActionRowBuilder().addComponents(channelInput),
        new ActionRowBuilder().addComponents(roleInput)
    );

      await interaction.showModal(modal);
      return;
    }

    if (interaction.customId === "poll_delete") {
      scheduledJobs.forEach(job => job.stop());
      scheduledJobs.length = 0;

      db.run("DELETE FROM polls", (err) => {
        if (err) {
          console.error(err);
          return interaction.reply({
            content: "❌ Fehler beim Löschen.",
            ephemeral: true
          });
        }

        return interaction.reply({
          content: "🗑 Alle Polls wurden gelöscht.",
          ephemeral: true
        });
      });

      return;
    }

    if (interaction.customId === "poll_list") {
      db.all("SELECT * FROM polls", [], (err, rows) => {
        if (err) {
          console.error(err);
          return interaction.reply({
            content: "❌ Fehler beim Laden",
            ephemeral: true
          });
        }

        if (!rows.length) {
          return interaction.reply({
            content: "📭 Keine Polls gespeichert",
            ephemeral: true
          });
        }

        const text = rows.map(p =>
          `ID: ${p.id}\nFrage: ${p.question}\nZeit: ${p.cron}`
        ).join("\n\n");

        return interaction.reply({
          content: text,
          ephemeral: true
        });
      });

      return;
    }
  }

  // MODAL (JETZT DEFINITIV DRIN)
  if (interaction.isModalSubmit()) {

    if (interaction.customId === "poll_modal") {

      const frage = interaction.fields.getTextInputValue("frage");
      const antworten = interaction.fields.getTextInputValue("antworten");
      const zeit = interaction.fields.getTextInputValue("zeit");
      const channelsInput = interaction.fields.getTextInputValue("channels");
      const roleId = interaction.fields.getTextInputValue("role");
      const channelIds = channelsInput.split(",").map(id => id.trim());

      const cron = require("node-cron");

      db.run(
        "INSERT INTO polls (question, answers, channels, cron, active) VALUES (?, ?, ?, ?, 1)",
        [frage, antworten, channelIds.join(","), zeit],
        (err) => {
          if (err) {
            console.error(err);
            return interaction.reply({
              content: "❌ Fehler beim Speichern",
              ephemeral: true
            });
          }

          const task = cron.schedule(zeit, async () => {
            for (const c of channelIds) {
              try {
                const channel = await interaction.client.channels.fetch(c);
                if (!channel) continue;

                const mention = roleId ? `<@&${roleId}>` : "";

        await channel.send({

         content: mention,
  poll: {
    question: { text: frage },
    answers: antworten.split(",").map(a => ({ text: a.trim() })),
    duration: 24,
    allowMultiselect: true,
  }
});

              } catch (err) {
                console.error(err);
              }
            }
          });

          scheduledJobs.push(task);

          return interaction.reply({
            content: `✅ Poll erstellt in mehreren Channels!`,
            ephemeral: true
          });
        }
      );
    }
  }

}); 

client.login(process.env.TOKEN);