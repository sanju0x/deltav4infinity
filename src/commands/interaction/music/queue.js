"use strict";

const responseEmojis = require("../../../settings/emoji");
const { requirePlayer } = require("../../../functions/music/musicGuards");
const { formatDuration, truncate } = require("../../../functions/core/format");
const { scheduleInteractionTimeout } = require("../../../functions/core/interactionTimeout");

const PAGE_SIZE = 5;
const FALLBACK_ARTWORK = "https://cdn.discordapp.com/embed/avatars/0.png";

function artwork(track, client) {
    return track?.info?.artworkUrl
        || client.user?.dynamicAvatarURL?.("png", 256)
        || client.user?.avatarURL
        || FALLBACK_ARTWORK;
}

function linkedTitle(track, maxLength = 70) {
    const title = truncate(track?.info?.title || "Unknown track", maxLength);
    return track?.info?.uri ? `[${title}](${track.info.uri})` : title;
}

function trackSection(client, track, heading) {
    const author = truncate(track?.info?.author || "Unknown artist", 45);
    const duration = track?.info?.isStream ? "LIVE" : formatDuration(track?.info?.duration);
    return {
        type: 9,
        components: [{
            type: 10,
            content: `**${heading}:** ${linkedTitle(track)}\n-# by **${author}**  •  \`${duration}\``
        }],
        accessory: {
            type: 11,
            media: { url: artwork(track, client) },
            description: `${track?.info?.title || "Track"} artwork`
        }
    };
}

function buildQueuePayload(client, player, requestedPage = 1, requesterId) {
    const tracks = player.queue.tracks || [];
    const current = player.queue.current;
    const totalPages = Math.max(1, Math.ceil(tracks.length / PAGE_SIZE));
    const numericPage = Number.isSafeInteger(Number(requestedPage)) ? Number(requestedPage) : 1;
    const page = Math.min(Math.max(numericPage, 1), totalPages);
    const start = (page - 1) * PAGE_SIZE;
    const pageItems = tracks.slice(start, start + PAGE_SIZE);
    const ownerId = requesterId || "unknown";

    const components = [
        { type: 10, content: "## **Music Queue**" },
        { type: 10, content: `${responseEmojis.queue} ${tracks.length ? `**${tracks.length}** upcoming track${tracks.length === 1 ? "" : "s"}.` : "There are no upcoming tracks."}` },
        { type: 14, divider: true, spacing: 1 }
    ];

    if (current) {
        components.push(trackSection(client, current, "Now Playing"));
        if (pageItems.length) components.push({ type: 14, divider: true, spacing: 1 });
    }

    if (pageItems.length) {
        pageItems.forEach((track, index) => {
            components.push(trackSection(client, track, `${start + index + 1}`));
        });
    } else {
        components.push({ type: 10, content: "### **Queue empty**\nUse `/play` to add the next track." });
    }

    components.push(
        { type: 14, divider: true, spacing: 1 },
        { type: 10, content: `**Page:** ${page}/${totalPages}\n**Total songs:** ${tracks.length}\n-# Loop mode: ${player.repeatMode || "off"}` },
        {
            type: 1,
            components: [
                { type: 2, style: 2, label: "Previous", custom_id: `queue:page:${ownerId}:${page - 1}`, disabled: page <= 1 },
                { type: 2, style: 2, label: `Page ${page}/${totalPages}`, custom_id: `queue:current:${ownerId}:${page}`, disabled: true },
                { type: 2, style: 2, label: "Next", custom_id: `queue:page:${ownerId}:${page + 1}`, disabled: page >= totalPages }
            ]
        },
        { type: 10, content: tracks.length > PAGE_SIZE
            ? "-# Hint: Use Previous and Next to browse the queue without opening another command."
            : "-# Hint: Use `/play` to add music or `/shuffle` to mix the upcoming order."
        }
    );

    return {
        flags: 32768,
        allowedMentions: { users: false },
        components: [{ type: 17, components }]
    };
}

module.exports = {
    data: {
        name: "queue",
        description: "Show the current queue.",
        options: [{ name: "page", description: "Page number", type: 4, required: false, min_value: 1 }]
    },
    buildQueuePayload,
    async execute(client, interaction) {
        const player = await requirePlayer(client, interaction, { requireVoiceMatch: false });
        if (!player) return;
        const page = interaction.data.options?.find(option => option.name === "page")?.value || 1;
        const requesterId = interaction.member?.id || interaction.user?.id;
        await interaction.createMessage(buildQueuePayload(client, player, page, requesterId));
        scheduleInteractionTimeout(interaction, "queue");
    }
};
