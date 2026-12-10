"use strict";
const emojis = require("../../../settings/emoji");
const { getPlayer } = require("../../../functions/core/prefixCommand");
const { buildPayload } = require("../../interaction/music/nowplaying");

module.exports = {
    name: "nowplaying", aliases: ["np", "now"], description: "Show the current now-playing card.", category: "music",
    permissions: { bot: [], user: [] }, settings: { voice: false, player: true, current: true }, devOnly: false,
    async execute(client, message) {
        const player = await getPlayer(client, message, { requireVoiceMatch: false });
        if (!player) return;
        const track = player.queue.current;
        if (!track) return message.channel.createMessage({ flags: 32768, components: [{ type: 17, components: [
            { type: 10, content: "## **Nothing playing**" },
            { type: 14, divider: true, spacing: 1 },
            { type: 10, content: `${emojis.info} There is no current track.` },
            { type: 10, content: "-# Hint: Join a voice channel and use `/play` to start listening." }
        ] }] });
        const payload = await buildPayload(client, player, track);
        return message.channel.createMessage(payload.content, payload.file ? [payload.file] : undefined);
    }
};
