"use strict";
const responseEmojis = require("../../../settings/emoji");

const { setVolume } = require("../../../database/helpers/musicSettings");
const { getPlayer } = require("../../../functions/core/prefixCommand");
const { updateNowPlayingMessage } = require("../../interaction/music/nowplaying");
module.exports = {
    name: "volume", aliases: ["vol"], description: "View or set volume from 0 to 150.", category: "music", permissions: { bot: ["Speak"], user: ["Speak"] }, settings: { voice: true, player: true, current: false }, devOnly: false,
    async execute(client, message, args) { const player = await getPlayer(client, message); if (!player) return; if (!args[0]) return message.channel.createMessage(panel("Volume", `Current volume: \`${player.volume}%\`.`)); const level = Math.min(Math.max(Number(args[0]), 0), 150); if (!Number.isFinite(level)) return message.channel.createMessage(panel("Invalid volume", "Use a number from 0 to 150.")); await player.setVolume(level); setVolume(message.guildID, level); await updateNowPlayingMessage(client, player); return message.channel.createMessage(panel("Volume updated", `Volume is now \`${level}%\`.`)); }
};

function panel(title, content, extra) {
    const outcomes = {
        "Volume": [responseEmojis.volumeUp, "Keep the volume comfortable for everyone in the voice channel."],
        "Invalid volume": [responseEmojis.error, "Choose a volume between 0% and 150%."],
        "Volume updated": [responseEmojis.volumeUp, "Keep the volume comfortable for everyone in the voice channel."]
    };
    const [status, hint] = outcomes[title] || [responseEmojis.info, "Keep the volume comfortable for everyone in the voice channel."];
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
