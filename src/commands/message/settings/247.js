"use strict";
const responseEmojis = require("../../../settings/emoji");

const { hasPermissions, voiceCheck } = require("../../../functions/core/permissions");
const {
    getMusicSettings,
    setTwentyFourSeven,
    setTwentyFourSevenChannel,
    setTextChannel
} = require("../../../database/helpers/musicSettings");
const { cancelEmptyQueueDisconnect } = require("../../../events/bot/client/voiceStateUpdate");

function reply(message, title, content, extra) {
    const outcomes = {
        "Missing permissions": [responseEmojis.warn, "Ask a server administrator to review the required permissions and role positions."],
        "24/7 mode disabled": [responseEmojis.voice, "Use `/247` to keep the player connected between queues."],
        "Not in voice": [responseEmojis.warn, "Join a voice channel and use `/play` to start listening; use the player's channel to control existing playback."],
        "24/7 mode enabled": [responseEmojis.voice, "Use `/play` to add music while the player stays connected."]
    };
    const [status, hint] = outcomes[title] || [responseEmojis.info, "Use `/play` to add music while the player stays connected."];
    return message.channel.createMessage({
        flags: 32768,
        components: [{ type: 17, components: [
            { type: 10, content: `## **${title}**` },
            { type: 14, divider: true, spacing: 1 },
            { type: 10, content: `${status} ${String(content).replace(/^-#\s?/gm, "")}` },

            { type: 10, content: `-# Hint: ${hint}` }
        ] }]
    });
}

module.exports = {
    name: "247",
    aliases: ["24/7", "twentyfourseven"],
    guildOnly: true,
    description: "Toggle 24/7 voice connection for this server.",
    category: "settings",
    permissions: { bot: ["Connect", "Speak"], user: ["Manage Guild"] },
    settings: { voice: true, player: false, current: false },
    devOnly: false,

    async execute(client, message) {
        if (!hasPermissions(message.member, ["manageGuild"])) {
            return reply(message, "Missing permissions", "You need the **Manage Server** permission to change 24/7 mode.");
        }

        const guild = client.guilds.get(message.guildID);
        const actor = guild.members.get(message.author.id);
        const settings = getMusicSettings(message.guildID);

        if (settings.twenty_four_seven) {
            setTwentyFourSeven(message.guildID, false);
            return reply(message, "24/7 mode disabled", "The bot may leave the voice channel after its queue is empty.");
        }

        const existingPlayer = client.lavalink.getPlayer(guild.id);
        const check = voiceCheck(guild, actor, existingPlayer?.voiceChannelId);
        if (!check.ok) {
            return reply(message, "Not in voice", check.reason);
        }

        let player = existingPlayer;
        if (!player) {
            player = client.lavalink.createPlayer({
                guildId: guild.id,
                voiceChannelId: check.channelId,
                textChannelId: message.channel.id,
                selfDeaf: true,
                volume: settings.volume,
                instaUpdateFiltersFix: true
            });
        }
        if (!player.connected) await player.connect();

        setTwentyFourSeven(message.guildID, true);
        setTwentyFourSevenChannel(message.guildID, check.channelId);
        setTextChannel(message.guildID, message.channel.id);
        cancelEmptyQueueDisconnect(player);

        return reply(message, "24/7 mode enabled", `Joined <#${check.channelId}> and will stay connected, auto-reconnecting if disconnected.`);
    }
};
