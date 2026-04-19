const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
} = require("discord.js");
const config = require("../config.js");
const { addRequest, getRequest, updateRequest, getNextId } = require("../queue.js");

module.exports = {
  name: "interactionCreate",
  async execute(interaction, client) {
    // ──────────────────────────────────────────
    // SLASH COMMANDS
    // ──────────────────────────────────────────
    if (interaction.isChatInputCommand()) {
      const command = client.commands.get(interaction.commandName);
      if (!command) return;
      try {
        await command.execute(interaction, client);
      } catch (err) {
        console.error(err);
        await interaction.reply({ content: "an error occurred", ephemeral: true });
      }
      return;
    }

    // ──────────────────────────────────────────
    // MODAL SUBMIT — FF Request Form
    // ──────────────────────────────────────────
    if (interaction.isModalSubmit() && interaction.customId === "ff_request_modal") {
      await interaction.deferReply({ ephemeral: true });

      const member = interaction.member;
      const animeName = interaction.fields.getTextInputValue("anime_name");
      const characterName = interaction.fields.getTextInputValue("character_name");
      const episode = interaction.fields.getTextInputValue("episode");
      const details = interaction.fields.getTextInputValue("details") || "None";

      // Check priority
      const isPriority = config.priorityRoleIds.some((id) => member.roles.cache.has(id));

      // Sequential request number instead of random ID
      const requestId = String(getNextId());

      // ── Build queue embed ──
      const queueEmbed = new EmbedBuilder()
        .setTitle(`${isPriority ? "priority " : ""}ff request #${requestId}`)
        .setColor(isPriority ? 0xffd700 : 0xffffff)
        .addFields(
          { name: ";anime", value: animeName, inline: true },
          { name: ";character", value: characterName, inline: true },
          { name: ";episode", value: episode, inline: true },
          { name: ";extra", value: details },
          { name: ";requested by", value: `<@${member.id}>`, inline: true },
          { name: ";status", value: "in queue..", inline: true }
        )
        .setFooter({ text: `Request ID: ${requestId}` })
        .setTimestamp();

      // ── Post to queue channel ──
      const queueChannel = await client.channels.fetch(config.queueChannelId);
      const queueMessage = await queueChannel.send({
        content: `<@${member.id}> your request has been added to the queue!`,
        embeds: [queueEmbed],
      });

      // ── Build maker embed with action buttons ──
      const makerEmbed = new EmbedBuilder()
        .setTitle(`${isPriority ? "[PRIORITY] " : ""}new ff request! — #${requestId}`)
        .setColor(isPriority ? 0xffd700 : 0xffffff)
        .addFields(
          { name: ";anime", value: animeName, inline: true },
          { name: ";character", value: characterName, inline: true },
          { name: ";episode", value: episode, inline: true },
          { name: ";extra", value: details },
          { name: ";requested by", value: `<@${member.id}>` }
        )
        .setFooter({ text: `Request ID: ${requestId} • Queue msg saved` })
        .setTimestamp();

      const actionRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`claim_${requestId}`)
          .setLabel("claim")
          .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
          .setCustomId(`done_${requestId}`)
          .setLabel("mark as done")
          .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
          .setCustomId(`cancel_${requestId}`)
          .setLabel("cancel")
          .setStyle(ButtonStyle.Secondary)
      );

      const makerChannel = await client.channels.fetch(config.makerChannelId);
      const makerMessage = await makerChannel.send({
      content: isPriority ? `<@&1349472896183173130> <@&1378617906723684432> priority request!` : null,
      embeds: [makerEmbed],
     components: [actionRow],
    });

      // ── Save to queue DB ──
      addRequest(requestId, {
        userId: member.id,
        animeName,
        characterName,
        episode,
        details,
        priority: isPriority,
        queueMessageId: queueMessage.id,
        makerMessageId: makerMessage.id,
        claimedBy: null,
      });

      await interaction.editReply({
        content: `your request **#${requestId}** has been submitted<3\nCheck <#${config.queueChannelId}> to track its status.`,
      });
      return;
    }

    // ──────────────────────────────────────────
    // BUTTON INTERACTIONS
    // ──────────────────────────────────────────
    if (interaction.isButton()) {
      const member = interaction.member;
      const isStaff = config.staffRoleIds.some((id) => member.roles.cache.has(id));

      if (!isStaff) {
        return interaction.reply({ content: "staff only interaction", ephemeral: true });
      }

      const [action, requestId] = interaction.customId.split("_");
      const request = getRequest(requestId);

      if (!request) {
        return interaction.reply({ content: "request not found </3", ephemeral: true });
      }

      // ── CLAIM ──
      if (action === "claim") {
        if (request.status === "claimed") {
          return interaction.reply({
            content: `request already claimed by <@${request.claimedBy}>.`,
            ephemeral: true,
          });
        }

        updateRequest(requestId, { status: "claimed", claimedBy: member.id });

        const makerChannel = await client.channels.fetch(config.makerChannelId);
        const makerMessage = await makerChannel.messages.fetch(request.makerMessageId);

        const updatedRow = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId(`claim_${requestId}`)
            .setLabel(`claimed by ${member.displayName}`)
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(true),
          new ButtonBuilder()
            .setCustomId(`done_${requestId}`)
            .setLabel("mark as done")
            .setStyle(ButtonStyle.Secondary),
          new ButtonBuilder()
            .setCustomId(`cancel_${requestId}`)
            .setLabel("cancel")
            .setStyle(ButtonStyle.Secondary)
        );

        await makerMessage.edit({ components: [updatedRow] });
        await interaction.reply({ content: `claimed request **#${requestId}**!`, ephemeral: true });
        return;
      }

      // ── DONE — show a modal to paste the result link ──
      if (action === "done") {
        const modal = new ModalBuilder()
          .setCustomId(`done_modal_${requestId}`)
          .setTitle(`Complete Request #${requestId}`);

        const linkInput = new TextInputBuilder()
          .setCustomId("result_link")
          .setLabel("paste the message link")
          .setStyle(TextInputStyle.Short)
          .setPlaceholder("https://discord.com/channels/...")
          .setRequired(true);

        modal.addComponents(new ActionRowBuilder().addComponents(linkInput));
        await interaction.showModal(modal);
        return;
      }

      // ── CANCEL ──
      if (action === "cancel") {
        updateRequest(requestId, { status: "cancelled" });

        const queueChannel = await client.channels.fetch(config.queueChannelId);
        const queueMessage = await queueChannel.messages.fetch(request.queueMessageId);

        const cancelledEmbed = EmbedBuilder.from(queueMessage.embeds[0])
          .setColor(0xffffff)
          .spliceFields(5, 1, { name: ";status", value: "cancelled", inline: true });

        await queueMessage.edit({ embeds: [cancelledEmbed] });

        const makerChannel = await client.channels.fetch(config.makerChannelId);
        const makerMessage = await makerChannel.messages.fetch(request.makerMessageId);
        const disabledRow = new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId(`claim_${requestId}`).setLabel("claim").setStyle(ButtonStyle.Secondary).setDisabled(true),
          new ButtonBuilder().setCustomId(`done_${requestId}`).setLabel("mark as done").setStyle(ButtonStyle.Secondary).setDisabled(true),
          new ButtonBuilder().setCustomId(`cancel_${requestId}`).setLabel("cancelled").setStyle(ButtonStyle.Secondary).setDisabled(true)
        );
        await makerMessage.edit({ components: [disabledRow] });

        await interaction.reply({ content: `request **#${requestId}** has been cancelled`, ephemeral: true });
        return;
      }
    }

    // ──────────────────────────────────────────
    // MODAL SUBMIT — Done Result Link
    // ──────────────────────────────────────────
    if (interaction.isModalSubmit() && interaction.customId.startsWith("done_modal_")) {
      await interaction.deferReply({ ephemeral: true });

      const requestId = interaction.customId.replace("done_modal_", "");
      const resultLink = interaction.fields.getTextInputValue("result_link");
      const request = getRequest(requestId);

      if (!request) {
        return interaction.editReply({ content: "request not found" });
      }

      updateRequest(requestId, { status: "done", resultLink });

      const queueChannel = await client.channels.fetch(config.queueChannelId);
      const queueMessage = await queueChannel.messages.fetch(request.queueMessageId);

      const doneEmbed = EmbedBuilder.from(queueMessage.embeds[0])
        .setColor(0xffffff)
        .spliceFields(5, 1, { name: ";status", value: `done! [ff link](${resultLink})`, inline: true });

      await queueMessage.edit({
        content: `<@${request.userId}> your ff is ready!`,
        embeds: [doneEmbed],
      });

      const makerChannel = await client.channels.fetch(config.makerChannelId);
      const makerMessage = await makerChannel.messages.fetch(request.makerMessageId);

      const disabledRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`claim_${requestId}`).setLabel("claim").setStyle(ButtonStyle.Secondary).setDisabled(true),
        new ButtonBuilder().setCustomId(`done_${requestId}`).setLabel("done").setStyle(ButtonStyle.Secondary).setDisabled(true),
        new ButtonBuilder().setCustomId(`cancel_${requestId}`).setLabel("cancel").setStyle(ButtonStyle.Secondary).setDisabled(true)
      );

      await makerMessage.edit({ components: [disabledRow] });

      // ── DM the requester ──
      try {
        const requester = await client.users.fetch(request.userId);
        const dmEmbed = new EmbedBuilder()
          .setTitle("your ff request is ready!")
          .setColor(0xffffff)
          .addFields(
            { name: ";anime", value: request.animeName, inline: true },
            { name: ";character", value: request.characterName, inline: true },
            { name: ";episode", value: request.episode, inline: true },
            { name: "view your ff", value: `[click here](${resultLink})` }
          )
          .setFooter({ text: `Request #${requestId}` })
          .setTimestamp();

        await requester.send({ embeds: [dmEmbed] });
      } catch {
        // User may have DMs disabled — queue ping already handles it
      }

      await interaction.editReply({ content: `request **#${requestId}** marked as done and user notified!` });
    }
  },
};
