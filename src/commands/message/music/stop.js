"use strict";
const responseEmojis = require("../../../settings/emoji");

const { removeNowPlayingMessage } = require("../../interaction/music/nowplaying");
const { getPlayer } = require("../../../functions/core/prefixCommand");
module.exports = {
    name: "stop", aliases: ["leave", "disconnect"], description: "Stop playback and leave voice.", category: "music",
    permissions: { bot: ["Speak", "Connect"], user: ["Speak", "Connect"] }, settings: { voice: true, player: true, current: false }, devOnly: false,
    async execute(client, message) {
        const player = await getPlayer(client, message); if (!player) return;
        await removeNowPlayingMessage(client, player); player.set("skipTwentyFourSevenReconnect", true); await player.destroy();
        return message.channel.createMessage(panel("Stopped", "Playback stopped and the queue was cleared."));
    }
};

function panel(title, content, extra) {

    const status = responseEmojis.stop;
    const hint = "Use `/play` to start a new queue.";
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
