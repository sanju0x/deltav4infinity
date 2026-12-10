"use strict";

const logger = require("../../../functions/core/logger");
const { getTwentyFourSevenGuilds, getMusicSettings } = require("../../../database/helpers/musicSettings");

function cancelEmptyQueueDisconnect(player) {
    if (!player) return;
    const timeout = player.getData?.("internal_queueempty");
    if (!timeout) return;
    clearTimeout(timeout);
    player.setData?.("internal_queueempty", undefined);
}

async function connectTwentyFourSevenPlayer(client, guildId, settings) {
    let player = client.lavalink.getPlayer(guildId);
    if (!player) {
        player = client.lavalink.createPlayer({
            guildId,
            voiceChannelId: settings.twenty_four_seven_channel_id,
            textChannelId: settings.text_channel_id || undefined,
            selfDeaf: true,
            volume: settings.volume,
            instaUpdateFiltersFix: true
        });
    } else {
        player.voiceChannelId = settings.twenty_four_seven_channel_id;
    }

    if (!player.connected) await player.connect();
    cancelEmptyQueueDisconnect(player);
    return player;
}

async function restoreTwentyFourSevenPlayers(client) {
    if (!client.restore247Ready) return;
    const nodes = client.lavalink.nodeManager.nodes;
    if (![...nodes.values()].some(node => node.connected)) return;

    client.pending247Reconnects ||= new Set();
    for (const saved of getTwentyFourSevenGuilds()) {
        const guildId = saved.guild_id;
        const guild = client.guilds.get(guildId);
        if (!guild || guild.unavailable || client.pending247Reconnects.has(guildId)) continue;

        client.pending247Reconnects.add(guildId);
        try {
            const settings = getMusicSettings(guildId);
            if (!settings.twenty_four_seven || !settings.twenty_four_seven_channel_id) continue;
            if (!guild.channels.has(settings.twenty_four_seven_channel_id)) {
                logger.warn(`Cannot restore 24/7 player in guild ${guildId}: saved voice channel is missing.`);
                continue;
            }

            await connectTwentyFourSevenPlayer(client, guildId, settings);
            logger.info(`Restored 24/7 player in guild ${guildId} to ${settings.twenty_four_seven_channel_id}.`);
        } catch (error) {
            logger.warn(`Could not restore 24/7 player in guild ${guildId}: ${error.message}`);
        } finally {
            client.pending247Reconnects.delete(guildId);
        }
    }
}

module.exports = {
    name: "voiceStateUpdate",

    async execute(client, member, oldState) {
        if (member.id !== client.user.id) return;
        if (!member.guild) return;

        const guildId = member.guild.id;
        const settings = getMusicSettings(guildId);
        if (!settings.twenty_four_seven || !settings.twenty_four_seven_channel_id) return;

        const nowChannelId = member.voiceState?.channelID || null;
        if (nowChannelId === settings.twenty_four_seven_channel_id) return;

        client.pending247Reconnects ||= new Set();
        if (client.pending247Reconnects.has(guildId)) return;
        client.pending247Reconnects.add(guildId);

        try {
            await connectTwentyFourSevenPlayer(client, guildId, settings);
            logger.info(`Reconnected 24/7 player in guild ${guildId} via voiceStateUpdate.`);
        } catch (error) {
            logger.warn(`Could not reconnect 24/7 player in guild ${guildId} via voiceStateUpdate: ${error.message}`);
        } finally {
            client.pending247Reconnects.delete(guildId);
        }
    },

    cancelEmptyQueueDisconnect,
    restoreTwentyFourSevenPlayers
};
