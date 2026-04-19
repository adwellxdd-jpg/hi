const {
  SlashCommandBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  InteractionContextType,
  ApplicationIntegrationType,
} = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("request")
    .setDescription("request a flowframe")
    .setIntegrationTypes([ApplicationIntegrationType.GuildInstall])
    .setContexts([InteractionContextType.Guild]),

  async execute(interaction) {
    const modal = new ModalBuilder()
      .setCustomId("ff_request_modal")
      .setTitle("request a flowframe form <33");

    const animeInput = new TextInputBuilder()
      .setCustomId("anime_name")
      .setLabel("➤anime")
      .setStyle(TextInputStyle.Short)
      .setPlaceholder("ex: demon slayer")
      .setRequired(true);

    const characterInput = new TextInputBuilder()
      .setCustomId("character_name")
      .setLabel("➞character name")
      .setStyle(TextInputStyle.Short)
      .setPlaceholder("ex: tanjiro")
      .setRequired(true);

    const episodeInput = new TextInputBuilder()
      .setCustomId("episode")
      .setLabel("➘episode")
      .setStyle(TextInputStyle.Short)
      .setPlaceholder("ex: season _, episode_")
      .setRequired(true);

    const detailsInput = new TextInputBuilder()
      .setCustomId("details")
      .setLabel("⇥details (optional)")
      .setStyle(TextInputStyle.Paragraph)
      .setPlaceholder("any specific moment?")
      .setRequired(false);

    modal.addComponents(
      new ActionRowBuilder().addComponents(animeInput),
      new ActionRowBuilder().addComponents(characterInput),
      new ActionRowBuilder().addComponents(episodeInput),
      new ActionRowBuilder().addComponents(detailsInput)
    );

    await interaction.showModal(modal);
  },
};
