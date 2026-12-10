"use strict";
const responseEmojis = require("../../../settings/emoji");

const { requirePlayer } = require("../../../functions/music/musicGuards");
const { getMusicSettings, setAutoplay } = require("../../../database/helpers/musicSettings");

function response(title, content, extra) {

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

module.exports = {
    data: {
        name: "autoplay",
        description: "Toggle unlimited recommended playback."
    },

    async execute(client, interaction) {
        const player = await requirePlayer(client, interaction);
        if (!player) return;

        const current = Boolean(getMusicSettings(interaction.guildID).autoplay);
        const enabled = !current;
        setAutoplay(interaction.guildID, enabled);
        return interaction.createMessage(response("Autoplay updated", enabled
            ? "Enabled. When the queue ends, it continues with source-based recommendations while avoiding recently played tracks."
            : "Disabled. The queue will stop normally when it ends."));
    }
};
