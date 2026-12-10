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

function response(title, content, extra) {
    const outcomes = {
        "Missing permissions": [responseEmojis.warn, "Ask a server administrator to review the required permissions and role positions."],
        "24/7 mode disabled": [responseEmojis.voice, "Use `/247` to keep the player connected between queues."],
        "Not in voice": [responseEmojis.warn, "Join a voice channel and use `/play` to start listening; use the player's channel to control existing playback."],
        "24/7 mode enabled": [responseEmojis.voice, "Use `/play` to add music while the player stays connected."]
    };
    const [status, hint] = outcomes[title] || [responseEmojis.info, "Use `/play` to add music while the player stays connected."];
    return {
        flags: 32768,
        components: [{ type: 17, components: [
            { type: 10, content: `## **${title}**` },
            { type: 14, divider: true, spacing: 1 },
            { type: 10, content: `${status} ${String(content).replace(/^-#\s?/gm, "")}` },

            { type: 10, content: `-# Hint: ${hint}` }
        ] }]
    };
}

module.exports = {
    data: { name: "247", description: "Toggle 24/7 voice connection for this server.", default_member_permissions: "32" },
    category: "settings",

    async execute(client, interaction) {
        const guild = client.guilds.get(interaction.guildID);
        const actor = guild?.members.get(interaction.member.id) || interaction.member;

        if (!hasPermissions(actor, ["manageGuild"])) {
            return interaction.createMessage(response("Missing permissions", "You need the **Manage Server** permission to change 24/7 mode.", 0xED4245));
        }

        const settings = getMusicSettings(interaction.guildID);

        if (settings.twenty_four_seven) {
            setTwentyFourSeven(interaction.guildID, false);
            return interaction.createMessage(response("24/7 mode disabled", "The bot may leave the voice channel after its queue is empty.", 0x57F287));
        }

        const existingPlayer = client.lavalink.getPlayer(guild.id);
        const check = voiceCheck(guild, actor, existingPlayer?.voiceChannelId);
        if (!check.ok) {
            return interaction.createMessage(response("Not in voice", check.reason, 0xED4245));
        }

        let player = existingPlayer;
        if (!player) {
            player = client.lavalink.createPlayer({
                guildId: guild.id,
                voiceChannelId: check.channelId,
                textChannelId: interaction.channel.id,
                selfDeaf: true,
                volume: settings.volume,
                instaUpdateFiltersFix: true
            });
        }
        if (!player.connected) await player.connect();

        setTwentyFourSeven(interaction.guildID, true);
        setTwentyFourSevenChannel(interaction.guildID, check.channelId);
        setTextChannel(interaction.guildID, interaction.channel.id);
        cancelEmptyQueueDisconnect(player);

        return interaction.createMessage(response("24/7 mode enabled", `Joined <#${check.channelId}> and will stay connected, auto-reconnecting if disconnected.`, 0x57F287));
    }
};
