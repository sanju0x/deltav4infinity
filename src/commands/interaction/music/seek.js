"use strict";
const responseEmojis = require("../../../settings/emoji");

const { requirePlayer } = require("../../../functions/music/musicGuards");
const { parseDuration, formatDuration } = require("../../../functions/core/format");

module.exports = {
    data: {
        name: "seek",
        description: "Seek to a position in the current track (e.g. 1m30s, 90s, 1:30).",
        options: [{ name: "position", description: "Timestamp to seek to", type: 3, required: true }]
    },

    async execute(client, interaction) {
        const player = await requirePlayer(client, interaction);
        if (!player) return;

        const track = player.queue.current;
        if (!track) {
            return interaction.createMessage({
                flags: 32768,
                components: [
                    {
                        type: 17,
                        components: [
                        { type: 10, content: "## **Nothing playing**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.warn} There's no track to seek in.` },
                        { type: 10, content: "-# Hint: Join a voice channel and use `/play` to start listening; use the player's channel to control existing playback." }
                    ]
                    }
                ]
            });
        }

        if (!track.info.isSeekable) {
            return interaction.createMessage({
                flags: 32768,
                components: [
                    {
                        type: 17,
                        components: [
                        { type: 10, content: "## **Can't seek**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.error} This track doesn't support seeking (e.g. a livestream).` },
                        { type: 10, content: "-# Hint: Check the arguments for `/seek` in `/help`." }
                    ]
                    }
                ]
            });
        }

        const raw = interaction.data.options.find((o) => o.name === "position").value;
        const ms = parseTimestamp(raw);

        if (ms === null || ms > track.info.duration) {
            return interaction.createMessage({
                flags: 32768,
                components: [
                    {
                        type: 17,
                        components: [
                        { type: 10, content: "## **Invalid position**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.error} Give me something like \`1m30s\`, \`90s\`, or \`1:30\`.` },
                        { type: 10, content: "-# Hint: Check the arguments for `/seek` in `/help`." }
                    ]
                    }
                ]
            });
        }

        await player.seek(ms);

        return interaction.createMessage({
            flags: 32768,
            components: [
                {
                    type: 17,
                    components: [
                        { type: 10, content: "## **Seeked**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.seek} Jumped to \`${formatDuration(ms)}\`.` },
                        { type: 10, content: "-# Hint: Use `/nowplaying` to check the current track." }
                    ]
                }
            ]
        });
    }
};

function parseTimestamp(raw) {
    if (/^\d+:\d{1,2}$/.test(raw)) {
        const [min, sec] = raw.split(":").map(Number);
        return (min * 60 + sec) * 1000;
    }
    return parseDuration(raw);
}
