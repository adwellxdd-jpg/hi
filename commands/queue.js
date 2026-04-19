const {
  SlashCommandBuilder,
  EmbedBuilder,
  InteractionContextType,
  ApplicationIntegrationType,
} = require("discord.js");
const { getAllPending } = require("../queue.js");
const { staffRoleIds } = require("../config.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("queue")
    .setDescription("View all pending FF requests (staff only)")
    .setIntegrationTypes([ApplicationIntegrationType.GuildInstall])
    .setContexts([InteractionContextType.Guild]),

  async execute(interaction) {
    const member = interaction.member;
    const isStaff = staffRoleIds.some((id) => member.roles.cache.has(id));

    if (!isStaff) {
      return interaction.reply({
        content: "❌ You don't have permission to view the full queue.",
        ephemeral: true,
      });
    }

    const pending = getAllPending();

    if (pending.length === 0) {
      return interaction.reply({ content: "✅ The queue is currently empty!", ephemeral: true });
    }

    const embed = new EmbedBuilder()
      .setTitle("📋 FF Request Queue")
      .setColor(0x5865f2)
      .setDescription(
        pending
          .map(([id, req], i) => {
            const tag = req.priority ? "⭐ **[PRIORITY]**" : "";
            return `**#${i + 1}** ${tag}\n> 🎌 ${req.animeName} • 👤 ${req.characterName} • 📺 Ep ${req.episode}\n> Requested by <@${req.userId}>`;
          })
          .join("\n\n")
      )
      .setFooter({ text: `${pending.length} request(s) pending` })
      .setTimestamp();

    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
