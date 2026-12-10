"use strict";
const responseEmojis = require("../../../settings/emoji");

const { getPlayer } = require("../../../functions/core/prefixCommand");
const { getMusicSettings, setAutoplay } = require("../../../database/helpers/musicSettings");

module.exports = {
    name: "autoplay",
    aliases: ["ap"],
    description: "Toggle unlimited recommended playback.",
    category: "music",
    permissions: { bot: ["Speak"], user: ["Speak"] },
    settings: { voice: true, player: true, current: false },
    devOnly: false,
    guildOnly: true,

    async execute(client, message) {
        const player = await getPlayer(client, message);
        if (!player) return;

        const current = Boolean(getMusicSettings(message.guildID).autoplay);
        const enabled = !current;
        setAutoplay(message.guildID, enabled);
        return message.channel.createMessage(panel("Autoplay updated", enabled
            ? "Enabled. When the queue ends, it continues with source-based recommendations while avoiding recently played tracks."
            : "Disabled. The queue will stop normally when it ends."));
    }
};

function panel(title, content, extra) {

    const status = responseEmojis.autoplay;
    let hint = "Use `/queue` to review upcoming music.";
    if (title === "Autoplay updated") hint = /^Disabled/i.test(content) ? "Use `/play` to add tracks manually." : "Use `/queue` to review upcoming music.";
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
