"use strict";

const logger = require("../core/logger");
const { getTwentyFourSevenGuilds, getMusicSettings } = require("../../database/helpers/musicSettings");

const REJOIN_DELAY_MS = 3_000;
const WATCHDOG_INTERVAL_MS = 30_000;

function cancelEmptyQueueDisconnect(player) {
    if (!player) return;
    const timeout = player.getData?.("internal_queueempty");
    if (!timeout) return;
    clearTimeout(timeout);
    player.setData?.("internal_queueempty", undefined);
}

// Put the bot back in the saved 24/7 channel if it is not there.
async function ensureTwentyFourSevenPlayer(client, guildId) {
    if (!client.restore247Ready) return;
    if (![...client.lavalink.nodeManager.nodes.values()].some(node => node.connected)) return;

    const settings = getMusicSettings(guildId);
    const channelId = settings.twenty_four_seven_channel_id;
    if (!settings.twenty_four_seven || !channelId) return;

    const guild = client.guilds.get(guildId);
    if (!guild || guild.unavailable) return;

    const channel = guild.channels.get(channelId);
    if (!channel) {
        logger.debug(`Cannot restore 24/7 player in guild ${guildId}: saved voice channel is missing.`);
        return;
    }

    client.pending247Reconnects ||= new Set();
    if (client.pending247Reconnects.has(guildId)) return;
    client.pending247Reconnects.add(guildId);

    try {
        let player = client.lavalink.getPlayer(guildId);
        // Trust Discord's voice state, not player.connected, which lags behind a disconnect.
        const inChannel = Boolean(channel.voiceMembers?.has(client.user.id));
        if (player && inChannel) return;

        if (!player) {
            player = client.lavalink.createPlayer({
                guildId,
                voiceChannelId: channelId,
                textChannelId: settings.text_channel_id || undefined,
                selfDeaf: true,
                volume: settings.volume,
                instaUpdateFiltersFix: true
            });
        }

        // connect() joins options.voiceChannelId, so both fields must be set.
        player.options.voiceChannelId = channelId;
        player.voiceChannelId = channelId;
        await player.connect();
        cancelEmptyQueueDisconnect(player);
        logger.info(`Joined 24/7 channel ${channelId} in guild ${guildId}.`);
    } catch (error) {
        logger.warn(`Could not restore 24/7 player in guild ${guildId}: ${error.message}`);
    } finally {
        client.pending247Reconnects.delete(guildId);
    }
}

// Short delay so Discord's voice state and any player teardown can settle first.
function scheduleTwentyFourSevenRejoin(client, guildId) {
    client.rejoin247Timers ||= new Map();
    if (client.rejoin247Timers.has(guildId)) return;

    const timer = setTimeout(() => {
        client.rejoin247Timers.delete(guildId);
        ensureTwentyFourSevenPlayer(client, guildId)
            .catch(error => logger.warn(`24/7 rejoin failed in guild ${guildId}: ${error.message}`));
    }, REJOIN_DELAY_MS);
    timer.unref?.();
    client.rejoin247Timers.set(guildId, timer);
}

async function restoreTwentyFourSevenPlayers(client) {
    for (const saved of getTwentyFourSevenGuilds()) {
        await ensureTwentyFourSevenPlayer(client, saved.guild_id)
            .catch(error => logger.warn(`24/7 restore failed in guild ${saved.guild_id}: ${error.message}`));
    }
}

// Catches anything that produced no event: gateway re-identify, failed join, node outage.
function startTwentyFourSevenWatchdog(client) {
    if (client.watchdog247) return;
    client.watchdog247 = setInterval(() => {
        restoreTwentyFourSevenPlayers(client)
            .catch(error => logger.warn(`24/7 watchdog failed: ${error.message}`));
    }, WATCHDOG_INTERVAL_MS);
    client.watchdog247.unref?.();
}

module.exports = {
    cancelEmptyQueueDisconnect,
    ensureTwentyFourSevenPlayer,
    scheduleTwentyFourSevenRejoin,
    restoreTwentyFourSevenPlayers,
    startTwentyFourSevenWatchdog
};
