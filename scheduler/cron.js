const cron = require("node-cron");
const db = require("../database/db");


module.exports = (client) => {
  db.all("SELECT * FROM polls WHERE active=1", [], (err, rows) => {

    if (err) {
      console.error(err);
      return;
    }

    rows.forEach(poll => {

      cron.schedule(poll.cron, async () => {

        const channels = poll.channels.split(",");

        for (const c of channels) {
          try {
            const channel = await client.channels.fetch(c) 
        

            if (!channel) continue;

            await channel.send({
              poll: {
                question: { text: poll.question },
                answers: poll.answers.split(",").map(a => ({ text: a })),
                duration: 24
              }
            });

          } catch (err) {
            console.error("Channel Fehler:", err);
          }
        }

        console.log("Poll gesendet:", poll.question);

      });

    });

  });
};
