const { REST, Routes } = require("discord.js");
const { token, clientId, guildId } = require("./config.js");
const fs = require("fs");
const path = require("path");

const commands = [];
const commandsPath = path.join(__dirname, "commands");
const commandFiles = fs.readdirSync(commandsPath).filter((f) => f.endsWith(".js"));

for (const file of commandFiles) {
  const command = require(path.join(commandsPath, file));
  if (!command.data) {
    console.warn(`⚠️  Skipping ${file} — missing data property`);
    continue;
  }
  commands.push(command.data.toJSON());
}

const rest = new REST({ version: "10" }).setToken(token);

(async () => {
  try {
    console.log("🔄 Registering guild-scoped app commands...");
    // Guild commands update instantly — no 1hr propagation delay like global commands
    await rest.put(Routes.applicationGuildCommands(clientId, guildId), { body: commands });
    console.log(`✅ Commands registered to guild ${guildId} only.`);
    console.log("ℹ️  These commands will NOT appear in DMs or other servers.");
  } catch (err) {
    console.error(err);
  }
})();
