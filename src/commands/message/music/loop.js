"use strict";
const responseEmojis = require("../../../settings/emoji");

const { getPlayer } = require("../../../functions/core/prefixCommand");
const { updateNowPlayingMessage } = require("../../interaction/music/nowplaying");
module.exports = {
    name: "loop", aliases: ["repeat"], description: "Set loop mode: off, track, or queue.", category: "music", permissions: { bot: ["Speak"], user: ["Speak"] }, settings: { voice: true, player: true, current: false }, devOnly: false,
    async execute(client, message, args) { const player = await getPlayer(client, message); if (!player) return; const mode = (args[0] || "off").toLowerCase(); if (!["off", "track", "queue"].includes(mode)) return message.channel.createMessage(panel("Invalid loop mode", "Use `off`, `track`, or `queue`.")); await player.setRepeatMode(mode); await updateNowPlayingMessage(client, player); return message.channel.createMessage(panel("Loop updated", `Loop mode is now \`${mode}\`.`)); }
};

function panel(title, content, extra) {
    const outcomes = {
        "Invalid loop mode": [responseEmojis.error, "Choose off, track, or queue as the repeat mode."],
        "Loop updated": [responseEmojis.loop, "Use `/loop` to choose off, track, or queue repeat."]
    };
    const [status, hint] = outcomes[title] || [responseEmojis.info, "Use `/loop` to choose off, track, or queue repeat."];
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
