"use strict";
const { updateNowPlayingMessage } = require("../../interaction/music/nowplaying");
const responseEmojis = require("../../../settings/emoji");

const { getPlayer } = require("../../../functions/core/prefixCommand");
module.exports = {
    name: "pause", aliases: [], description: "Pause the current track.", category: "music", permissions: { bot: ["Speak"], user: ["Speak"] }, settings: { voice: true, player: true, current: true }, devOnly: false,
    async execute(client, message) { const player = await getPlayer(client, message); if (!player) return; await player.pause(); await updateNowPlayingMessage(client, player); return message.channel.createMessage({ flags: 32768, components: [{ type: 17, components: [
            { type: 10, content: "## **Playback paused**" },
            { type: 14, divider: true, spacing: 1 },
            { type: 10, content: responseEmojis.pause + " " + "Playback paused." },

            { type: 10, content: "-# Hint: Use `/resume` to continue playback." }
        ] }] }); }
};
