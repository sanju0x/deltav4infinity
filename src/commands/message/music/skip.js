"use strict";
const responseEmojis = require("../../../settings/emoji");

const { getPlayer } = require("../../../functions/core/prefixCommand");
module.exports = {
    name: "skip", aliases: ["s", "next"], description: "Skip the current track.", category: "music",
    permissions: { bot: ["Speak"], user: ["Speak"] }, settings: { voice: true, player: true, current: false }, devOnly: false,
    async execute(client, message, args) {
        const player = await getPlayer(client, message); if (!player) return;
        const to = Number(args[0]); await player.skip(Number.isInteger(to) && to > 0 ? to - 1 : 0);
        return message.channel.createMessage(panel("Skipped", "The current track was skipped."));
    }
};

function panel(title, content, extra) {

    const status = responseEmojis.skip;
    const hint = "Use `/nowplaying` to check the current track.";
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
