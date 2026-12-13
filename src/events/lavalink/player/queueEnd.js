"use strict";

const { cancelEmptyQueueDisconnect } = require("../../../functions/music/twentyFourSeven");
const { getMusicSettings } = require("../../../database/helpers/musicSettings");
const { getGuildSettings } = require("../../../database/helpers/guildSettings");
const { supportsLavalinkRecommendations } = require("../../../functions/music/autoplay");
const { setIdleVoiceStatus } = require("../../../functions/music/voiceChannelStatus");
const config = require("../../../settings/config");
const emojis = require("../../../settings/emoji");
const logger = require("../../../functions/core/logger");
const { stopNowPlayingUpdates } = require("../track/trackStart");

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

async function sendQueueEndMessage(client, player) {
    const channel = client.getChannel(player.textChannelId);
    if (!channel) return;

    const settings = getMusicSettings(player.guildId);
    const canExplore = supportsLavalinkRecommendations(player.get("lastPlayedTrack"));
    const description = settings.twenty_four_seven
        ? "The queue is empty. Staying connected because 24/7 mode is enabled."
        : "The queue is empty. I will leave the voice channel in 30 seconds unless more music is queued.";
    const components = [
        { type: 10, content: "## **Queue finished**" },
        { type: 14, divider: true, spacing: 1 },
        { type: 10, content: `${emojis.queue} ${description}` },
        { type: 1, components: [{ type: 2, style: 3, label: "Explore", custom_id: "music:explore", disabled: !canExplore }] },
        { type: 10, content: `-# Hint: ${canExplore ? "Select Explore to review suggestions before adding them to the queue." : "Use `/play` to start a new queue."}` }
    ];

    await channel.createMessage({ flags: 32768, components: [{ type: 17, components }] }).catch(() => {});
}

module.exports = {
    name: "queueEnd",

    async execute(client, player) {
        await removeNowPlayingMessage(client, player);
        const prefix = getGuildSettings(player.guildId).prefix || config.prefix;
        await setIdleVoiceStatus(client, player, prefix);
        if (player.get("suppressQueueEndMessage")) return;

        const settings = getMusicSettings(player.guildId);
        if (settings.twenty_four_seven) cancelEmptyQueueDisconnect(player);

        await sendQueueEndMessage(client, player);
    }
};
