"use strict";
const responseEmojis = require("../../../settings/emoji");

const { requirePlayer } = require("../../../functions/music/musicGuards");
const { updateNowPlayingMessage } = require("./nowplaying");

module.exports = {
    data: {
        name: "loop",
        description: "Set the loop mode.",
        options: [
            {
                name: "mode",
                description: "Loop mode",
                type: 3,
                required: true,
                choices: [
                    { name: "Off", value: "off" },
                    { name: "Track", value: "track" },
                    { name: "Queue", value: "queue" }
                ]
            }
        ]
    },

    async execute(client, interaction) {
        const player = await requirePlayer(client, interaction);
        if (!player) return;

        const mode = interaction.data.options.find((o) => o.name === "mode").value;
        await player.setRepeatMode(mode);
        await updateNowPlayingMessage(client, player);

        return interaction.createMessage({
            flags: 32768,
            components: [
                {
                    type: 17,
                    components: [
                        { type: 10, content: "## **Loop mode set**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${mode === "track" ? responseEmojis.loopOne : responseEmojis.loop} Loop mode is now \`${mode}\`.` },
                        { type: 10, content: "-# Hint: Use `/loop` to choose off, track, or queue repeat." }
                    ]
                }
            ]
        });
    }
};
