"use strict";
const responseEmojis = require("../../../settings/emoji");

const { requirePlayer } = require("../../../functions/music/musicGuards");
const filterPresets = require("../../../settings/filter");

module.exports = {
    data: {
        name: "filters",
        description: "Apply an audio filter preset.",
        options: [
            {
                name: "preset",
                description: "Which filter to apply",
                type: 3,
                required: true,
                choices: filterPresets.order.map((key) => ({ name: filterPresets.presets[key].label, value: key }))
            }
        ]
    },

    async execute(client, interaction) {
        const player = await requirePlayer(client, interaction);
        if (!player) return;

        const key = interaction.data.options.find((o) => o.name === "preset").value;
        const preset = filterPresets.presets[key];
        if (!preset) return;

        await preset.apply(player);

        return interaction.createMessage({
            flags: 32768,
            components: [
                {
                    type: 17,
                    components: [
                        { type: 10, content: "## **Filter applied**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.filter} Now using: **${preset.label}**` },
                        { type: 10, content: "-# Hint: Use `/filters` with Clear / Reset to restore the original sound." }
                    ]
                }
            ]
        });
    }
};
