"use strict";
const { updateNowPlayingMessage } = require("../../interaction/music/nowplaying");
const responseEmojis = require("../../../settings/emoji");

const { getPlayer } = require("../../../functions/core/prefixCommand");
module.exports = {
    name: "resume", aliases: ["unpause"], description: "Resume the current track.", category: "music", permissions: { bot: ["Speak"], user: ["Speak"] }, settings: { voice: true, player: true, current: true }, devOnly: false,
    async execute(client, message) { const player = await getPlayer(client, message); if (!player) return; await player.resume(); await updateNowPlayingMessage(client, player); return message.channel.createMessage({ flags: 32768, components: [{ type: 17, components: [
            { type: 10, content: "## **Playback resumed**" },
            { type: 14, divider: true, spacing: 1 },
            { type: 10, content: responseEmojis.resume + " " + "Playback resumed." },

            { type: 10, content: "-# Hint: Use `/pause` to pause playback again." }
        ] }] }); }
};
