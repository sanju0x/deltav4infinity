"use strict";
const responseEmojis = require("../../settings/emoji");


async function requirePlayer(client, interaction, { requireVoiceMatch = true } = {}) {
    const player = client.lavalink.getPlayer(interaction.guildID);
    if (!player) {
        await interaction.createMessage({
            flags: 32768,
            components: [
                {
                    type: 17,
                    components: [
                        { type: 10, content: "## **Nothing playing**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.warn} ${"There's no active player in this server."}` },
                        { type: 10, content: "-# Hint: Join a voice channel and use `/play` to start listening; use the player's channel to control existing playback." }
                    ]
                }
            ]
        });
        return null;
    }

    if (requireVoiceMatch) {
        const memberVoiceChannel = interaction.member?.voiceState?.channelID;
        if (memberVoiceChannel !== player.voiceChannelId) {
            await interaction.createMessage({
                flags: 32768,
                components: [
                    {
                        type: 17,
                        components: [
                        { type: 10, content: "## **Wrong voice channel**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.warn} ${"You need to be in the same voice channel as me to do that."}` },
                        { type: 10, content: "-# Hint: Join a voice channel and use `/play` to start listening; use the player's channel to control existing playback." }
                    ]
                    }
                ]
            });
            return null;
        }
    }

    return player;
}

module.exports = { requirePlayer };
