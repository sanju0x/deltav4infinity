"use strict";
const responseEmojis = require("../../../settings/emoji");

const { getPlayer } = require("../../../functions/core/prefixCommand");
module.exports = {
    name: "previous", aliases: ["prev", "back"], description: "Play the previous track again.", category: "music", permissions: { bot: ["Speak"], user: ["Speak"] }, settings: { voice: true, player: true, current: false }, devOnly: false,
    async execute(client, message) { const player = await getPlayer(client, message); if (!player) return; const track = await player.queue.shiftPrevious(); if (!track) return message.channel.createMessage(panel("No previous track", "There is no previous track available.")); await player.play({ clientTrack: track }); return message.channel.createMessage(panel("Playing previous", `Now playing: ${track.info.title}`)); }
};

function panel(title, content, extra) {
    const outcomes = {
        "No previous track": [responseEmojis.warn, "Use `/nowplaying` to check the current track."],
        "Playing previous": [responseEmojis.previous, "Use `/nowplaying` to check the current track."]
    };
    const [status, hint] = outcomes[title] || [responseEmojis.info, "Use `/nowplaying` to check the current track."];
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
