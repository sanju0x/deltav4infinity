"use strict";
const responseEmojis = require("../../../settings/emoji");

const { requirePlayer } = require("../../../functions/music/musicGuards");

module.exports = {
    data: {
        name: "skip",
        description: "Skip the current track.",
        options: [
            {
                name: "to",
                description: "Skip forward to a specific position in the queue (optional)",
                type: 4,
                required: false,
                min_value: 1
            }
        ]
    },

    async execute(client, interaction) {
        const player = await requirePlayer(client, interaction);
        if (!player) return;

        const to = interaction.data.options?.find((o) => o.name === "to")?.value;
        const skipped = player.queue.current;

        await player.skip(to ? to - 1 : 0);

        return interaction.createMessage({
            flags: 32768,
            components: [
                {
                    type: 17,
                    components: [
                        { type: 10, content: "## **Skipped**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.skip} ${skipped ? `Skipped **${skipped.info.title}**.` : "Skipped the current track."}` },
                        { type: 10, content: "-# Hint: Use `/nowplaying` to check the current track." }
                    ]
                }
            ]
        });
    }
};
