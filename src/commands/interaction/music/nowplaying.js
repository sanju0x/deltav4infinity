"use strict";

const emojis = require("../../../settings/emoji");
const { requirePlayer } = require("../../../functions/music/musicGuards");
const logger = require("../../../functions/core/logger");
const {
    buildNowPlayingPayload,
    editNowPlayingPanel,
    renderNowPlayingCard,
    stopNowPlayingUpdates
} = require("../../../events/lavalink/track/trackStart");

async function buildPayload(client, player, track) {
    try {
        const image = await renderNowPlayingCard(track, player);
        return { content: {}, file: { file: image, name: "nowplaying.png" } };
    } catch (error) {
        logger.debug(`Could not render now-playing card: ${error.message}`);
        return { content: { content: "Could not render the now-playing card." }, file: null };
    }
}

async function removeNowPlayingMessage(client, player) {
    stopNowPlayingUpdates(player);
    const messageId = player.get("nowPlayingMessageId");
    if (!messageId) return;

    player.set("nowPlayingMessageId", null);
    const channel = client.getChannel(player.textChannelId);
    if (!channel) return;
    await channel.deleteMessage(messageId).catch(error => {
        logger.debug(`Could not remove now-playing panel ${messageId}: ${error.message}`);
    });
}

async function updateNowPlayingMessage(client, player, clickedMessage) {
    const messageId = player.get("nowPlayingMessageId");
    const track = player.queue.current;
    if ((!messageId && !clickedMessage?.id) || !track) return;

    const targets = new Map();
    if (messageId) targets.set(`${player.textChannelId}:${messageId}`, { channelId: player.textChannelId, id: messageId });
    const isNowPlayingPanel = clickedMessage?.components?.some(container =>
        container.components?.some(row =>
            row.type === 1 && row.components?.some(button => (button.custom_id || button.customID) === "music:pauseresume")
        )
    );
    if (isNowPlayingPanel && clickedMessage.id && clickedMessage.channel?.id) {
        targets.set(`${clickedMessage.channel.id}:${clickedMessage.id}`, { channelId: clickedMessage.channel.id, id: clickedMessage.id });
    }

    const payload = await buildNowPlayingPayload(player, track);
    for (const target of targets.values()) {
        const channel = client.getChannel(target.channelId);
        if (!channel) continue;
        await editNowPlayingPanel(channel, target.id, payload).catch(error => {
            logger.debug(`Could not update now-playing panel ${target.id}: ${error.message}`);
        });
    }
}

module.exports = {
    data: { name: "nowplaying", description: "Show the current now-playing card." },
    buildPayload,
    removeNowPlayingMessage,
    updateNowPlayingMessage,
    async execute(client, interaction) {
        const player = await requirePlayer(client, interaction, { requireVoiceMatch: false });
        if (!player) return;
        const track = player.queue.current;
        if (!track) return interaction.createMessage({ flags: 32768, components: [{ type: 17, components: [
            { type: 10, content: "## **Nothing playing**" },
            { type: 14, divider: true, spacing: 1 },
            { type: 10, content: `${emojis.info} There is no current track.` },
            { type: 10, content: "-# Hint: Join a voice channel and use `/play` to start listening." }
        ] }] });
        const payload = await buildPayload(client, player, track);
        return interaction.createMessage(payload.content, payload.file ? [payload.file] : undefined);
    }
};
