"use strict";
const responseEmojis = require("../../../settings/emoji");


const activity = require("../../../database/helpers/botActivity");
const logger = require("../../../functions/core/logger");
const { isOwner } = require("../../../functions/core/permissions");
const { isMaintenanceEnabled } = require("../../../database/helpers/botSettings");
const { isBetaTester } = require("../../../functions/core/betaTester");
const { setVolume } = require("../../../database/helpers/musicSettings");
const { fetchLyrics } = require("../../../functions/music/lyrics");
const { updateNowPlayingMessage, removeNowPlayingMessage } = require("../../../commands/interaction/music/nowplaying");
const { formatDuration, truncate } = require("../../../functions/core/format");
const { getLavalinkRecommendations, supportsLavalinkRecommendations } = require("../../../functions/music/autoplay");
const filterPresets = require("../../../settings/filter");

const InteractionType = { PING: 1, APPLICATION_COMMAND: 2, MESSAGE_COMPONENT: 3, AUTOCOMPLETE: 4 };

module.exports = {
    name: "interactionCreate",

    async execute(client, interaction) {
        const user = interaction.member?.user || interaction.user || interaction.member;
        if (user && await activity.blocked(user.id, interaction.guildID)) return interaction.createMessage(ephemeralPanel("Access restricted", "Bot access is blocked."));
        if ([InteractionType.APPLICATION_COMMAND, InteractionType.MESSAGE_COMPONENT].includes(interaction.type) &&
            isMaintenanceEnabled() && !isOwner(user?.id) && !await isBetaTester(client, user?.id, interaction.member)) {
            return interaction.createMessage(ephemeralPanel("Under maintenance", "The bot is currently under maintenance. Please try again later."));
        }
        if (interaction.type === InteractionType.APPLICATION_COMMAND) {
            return handleCommand(client, interaction);
        }
        if (interaction.type === InteractionType.MESSAGE_COMPONENT) {
            activity.observe(client, user, interaction.guildID);
            return handleComponent(client, interaction);
        }
    }
};

async function handleCommand(client, interaction) {
    const command = client.interactionCommands.get(interaction.data.name);
    if (!command) return;
    if (interaction.guildID && require("../../../database/helpers/guildSettings").disabledCommands(interaction.guildID).includes(command.data.name)) return interaction.createMessage(ephemeralPanel("Command disabled", "This command is disabled in this server."));

    const userId = interaction.member?.id || interaction.user?.id;
    const owner = isOwner(userId);

    if (command.ownerOnly && !owner) {
        return interaction.createMessage({
            flags: 32768,
            components: [
                {
                    type: 17,
                    components: [
                        { type: 10, content: "## **No access**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.warn} ${"This command is owner-only."}` },
                        { type: 10, content: "-# Hint: Ask a server administrator to review the required permissions and role positions." }
                    ]
                }
            ]
        });
    }

    try {
        activity.observe(client, interaction.member?.user || interaction.user || interaction.member, interaction.guildID, command.data.name);
        await command.execute(client, interaction);
    } catch (err) {
        logger.error(`Error running /${interaction.data.name}:`, err);

        const errorMessage = {
            flags: 32768,
            components: [
                {
                    type: 17,
                    components: [
                        { type: 10, content: "## **Something went wrong**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.error} ${"That command hit an unexpected error. Please try again in a moment."}` },
                        { type: 10, content: "-# Hint: Try again in a moment; contact the bot team if the problem continues." }
                    ]
                }
            ]
        };

        try {
            if (interaction.acknowledged) await interaction.createFollowup(errorMessage);
            else await interaction.createMessage(errorMessage);
        } catch {}
    }
}

function ephemeralPanel(title, content, statusOverride) {
    const outcomes = {
        "Access restricted": [responseEmojis.warn, "Contact the bot owner if you believe this restriction is incorrect."],
        "Under maintenance": [responseEmojis.warn, "Try this command again after maintenance ends."],
        "Command disabled": [responseEmojis.warn, "An administrator can enable this command with `/config`."],
        "No access": [responseEmojis.warn, "Only an authorized user can perform this action."],
        "Nothing playing": [responseEmojis.info, "Use `/play` to start a new queue."],
        "Wrong voice channel": [responseEmojis.warn, "Join the player's voice channel to use these controls."],
        "Explore unavailable": [responseEmojis.warn, "Explore requires a supported recommendation source or an ISRC."],
        "No suggestions": [responseEmojis.info, "Try another track or verify that its recommendation source is enabled on Lavalink."],
        "This list isn't yours": [responseEmojis.warn, "Open Explore yourself to receive your own suggestions."],
        "Suggestions expired": [responseEmojis.warn, "Open Explore again to request fresh suggestions."],
        "Added to queue": [responseEmojis.queue, "Use `/queue` to review the added tracks."],
        "No previous track": [responseEmojis.info, "Use `/queue` to review upcoming tracks."],
        "Previous track": [responseEmojis.previous, "Use `/nowplaying` to view the current track."],
        "Track skipped": [responseEmojis.skip, "Use `/queue` to review the upcoming tracks."],
        "Playback stopped": [responseEmojis.stop, "Use `/play` to start a new queue."],
        "Playback resumed": [responseEmojis.resume, "Use Pause on the player to pause playback again."],
        "Playback paused": [responseEmojis.pause, "Use Resume on the player to continue listening."],
        "Loop updated": [responseEmojis.loop, "Loop cycles through off, track, and queue."],
        "Queue shuffled": [responseEmojis.shuffle, "Use `/queue` to review the new playback order."],
        "Can't seek": [responseEmojis.warn, "Live streams and non-seekable tracks do not support seeking."],
        "Seeked": [responseEmojis.seek, "Use `/nowplaying` to check the playback position."],
        "Volume updated": [responseEmojis.volumeUp, "Keep the volume comfortable for everyone in the channel."],
        "Filter applied": [responseEmojis.filter, "Choose another preset from the dashboard or clear all filters."],
        "Filters cleared": [responseEmojis.filter, "Playback is using the original, unfiltered sound."]
    };
    const [defaultStatus, hint] = outcomes[title] || [responseEmojis.info, "Use `/nowplaying` to return to the player controls."];
    const status = statusOverride || defaultStatus;
    return { flags: 32768 | 64, components: [{ type: 17, components: [
        { type: 10, content: `## **${title}**` },
        { type: 14, divider: true, spacing: 1 },
        { type: 10, content: `${status} ${String(content).replace(/^-#\s?/gm, "")}` },
        { type: 10, content: `-# Hint: ${hint}` }
    ] }] };
}

async function sendStoppedMessage(client, player) {
    const channel = client.getChannel(player.textChannelId);
    if (!channel) return;

    const components = [
        { type: 10, content: "## **Playback stopped**" },
        { type: 14, divider: true, spacing: 1 },
        { type: 10, content: `${responseEmojis.stop} Playback was stopped and the queue was cleared.` },
        { type: 10, content: "-# Hint: Use `/play` to start a new queue." }
    ];
    await channel.createMessage({ flags: 32768, components: [{ type: 17, components }] }).catch(() => {});
}


async function handleComponent(client, interaction) {
    const customId = interaction.data.custom_id;
    if (customId?.startsWith("tripwire:details:")) {
        const action = customId.split(":")[2];
        const { detailsPayload } = require("../../../functions/moderation/tripwire");
        return interaction.createMessage(detailsPayload(action));
    }
    if (customId?.startsWith("stats:")) {
        const stats = client.interactionCommands.get("stats");
        if (!stats?.handleButton) return;
        return stats.handleButton(client, interaction, customId);
    }
    if (customId === "help:category" || customId?.startsWith("help:category:")) {
        const { panel } = require("../../../commands/interaction/general/help");
        const { getGuildSettings } = require("../../../database/helpers/guildSettings");
        const config = require("../../../settings/config");
        const prefix = interaction.guildID ? getGuildSettings(interaction.guildID).prefix || config.prefix : config.prefix;
        const selected = interaction.data.values?.[0] || "general";
        const requesterId = customId.split(":")[2] || interaction.member?.id || interaction.user?.id;
        return interaction.editParent({
            flags: 32768,
            allowedMentions: { users: false },
            components: [{ type: 17, components: panel(client, prefix, selected, requesterId).components }]
        });
    }
    if (customId?.startsWith("queue:page:")) {
        const [, , requesterId, rawPage] = customId.split(":");
        const userId = interaction.member?.id || interaction.user?.id;
        if (requesterId !== "unknown" && requesterId !== userId) {
            return interaction.createMessage(ephemeralPanel("This list isn't yours", "Open `/queue` to browse your own queue panel."));
        }

        const player = client.lavalink.getPlayer(interaction.guildID);
        if (!player) return interaction.createMessage(ephemeralPanel("Nothing playing", "There's no active queue anymore."));
        const { buildQueuePayload } = require("../../../commands/interaction/music/queue");
        return interaction.editParent(buildQueuePayload(client, player, Number(rawPage) || 1, requesterId));
    }
    if (customId?.startsWith("developer:restart:")) {
        const { isOwner } = require("../../../functions/core/permissions");
        const requesterId = customId.split(":")[2];
        const userId = interaction.member?.id || interaction.user?.id;
        if (!isOwner(userId) || userId !== requesterId) {
            return interaction.createMessage(ephemeralPanel("No access", "Only the developer who requested this restart can confirm it."));
        }

        const { restartProcess } = require("../../../commands/message/developer/restart");
        await interaction.createMessage({
            flags: 32768,
            components: [{ type: 17, components: [
                        { type: 10, content: "## **Restarting**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.success} ${"Restart confirmed. Playback will stop while this cluster restarts."}` },
                        { type: 10, content: "-# Hint: Wait until the bot reconnects before running another command." }
                    ] }]
        });
        restartProcess(client, userId);
        return;
    }
    if (!customId?.startsWith("music:")) return;

    const action = customId.split(":")[1];
    const player = client.lavalink.getPlayer(interaction.guildID);

    if (!player) {
        return interaction.createMessage(ephemeralPanel("Nothing playing", "There's no active player anymore."));
    }

    if (interaction.member?.voiceState?.channelID !== player.voiceChannelId) {
        return interaction.createMessage(ephemeralPanel("Wrong voice channel", "Join my voice channel to control playback."));
    }

    switch (action) {
        case "explore": {
            const sourceTrack = player.get("lastPlayedTrack");
            if (!supportsLavalinkRecommendations(sourceTrack)) {
                return interaction.createMessage(ephemeralPanel("Explore unavailable", "This track does not expose a supported recommendation source or ISRC."));
            }

            await interaction.defer(64);
            const tracks = await getLavalinkRecommendations(player, sourceTrack, 10);
            if (!tracks.length) {
                return interaction.createFollowup(ephemeralPanel("No suggestions", `I couldn't find playable suggestions for **${truncate(sourceTrack.info.title, 80)}**.`));
            }

            const userId = interaction.member?.id || interaction.user?.id;
            player.set(`autoplaySuggestions:${userId}`, tracks);
            const list = tracks.map((track, index) => `**${index + 1}.** ${truncate(track.info.title, 60)} — ${truncate(track.info.author, 40)}`).join("\n");
            return interaction.createFollowup({
                flags: 32768 | 64,
                components: [{
                    type: 17,
                    components: [
                        { type: 10, content: "## **Explore suggestions**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.info} ${String(list).replace(/^-#\s?/gm, "")}` },
                        {
                            type: 1,
                            components: [{ type: 2, style: 3, label: "Add to queue", custom_id: `music:autoplayadd:${userId}` }]
                        },
                        { type: 10, content: "-# Hint: Select Add to queue to confirm these suggestions." }
                    ]
                }]
            });
        }
        case "autoplayadd": {
            const userId = interaction.member?.id || interaction.user?.id;
            const suggestionOwnerId = customId.split(":")[2];
            if (userId !== suggestionOwnerId) {
                return interaction.createMessage(ephemeralPanel("This list isn't yours", "Only the person who opened these suggestions can add them."));
            }

            const key = `autoplaySuggestions:${userId}`;
            const tracks = player.get(key);
            if (!Array.isArray(tracks) || !tracks.length) {
                return interaction.createMessage(ephemeralPanel("Suggestions expired", "Open Explore again to get a new set of suggestions."));
            }

            // Clear the saved set before queueing so a double-click cannot add it twice.
            player.set(key, null);
            player.queue.add(tracks);
            if (!player.playing && !player.paused) await player.play();
            return interaction.createMessage(ephemeralPanel("Added to queue", `${tracks.length} suggestion(s) were added to the queue.`));
        }
        case "previous": {
            const previous = await player.queue.shiftPrevious();
            if (!previous) {
                return interaction.createMessage(ephemeralPanel("No previous track", "There's no previous track to go back to."));
            }
            await player.play({ clientTrack: previous });
            return interaction.createMessage(ephemeralPanel("Previous track", "Playing the previous track."));
        }
        case "pauseresume": {
            const resumed = player.paused;
            if (resumed) await player.resume();
            else await player.pause();
            await updateNowPlayingMessage(client, player, interaction.message);
            return interaction.createMessage(ephemeralPanel(resumed ? "Playback resumed" : "Playback paused", resumed ? "Playback resumed." : "Playback paused."));
        }
        case "skip": {
            await player.skip();
            return interaction.createMessage(ephemeralPanel("Track skipped", "Skipping to the next track."));
        }
        case "stop": {
            await removeNowPlayingMessage(client, player);
            player.set("skipTwentyFourSevenReconnect", true);
            player.set("suppressQueueEndMessage", true);
            await player.destroy();
            await sendStoppedMessage(client, player);
            return interaction.createMessage(ephemeralPanel("Playback stopped", "The player and queue have been cleared."));
        }
        case "loop": {
            const modes = ["off", "track", "queue"];
            const next = modes[(modes.indexOf(player.repeatMode) + 1) % modes.length];
            await player.setRepeatMode(next);
            await updateNowPlayingMessage(client, player, interaction.message);
            return interaction.createMessage(ephemeralPanel("Loop updated", `Loop mode is now **${next}**.`));
        }
        case "dashboard": {
            return interaction.createMessage({
                flags: 32768 | 64,
                components: [
                    {
                        type: 17,
                        components: [
                        { type: 10, content: "## **Music dashboard**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.music} ${"More controls for the current player."}` },
                        {
                                type: 1,
                                components: [
                                    { type: 2, style: 2, label: "Previous", custom_id: "music:previous" },
                                    { type: 2, style: 2, label: "Loop", custom_id: "music:loop" },
                                    { type: 2, style: 2, label: "Lyrics", custom_id: "music:lyrics" },
                                    { type: 2, style: 2, label: "Queue", custom_id: "music:queue" },
                                    { type: 2, style: 2, label: "Shuffle", custom_id: "music:shuffle" }
                                ]
                            },
                        {
                                type: 1,
                                components: [
                                    { type: 2, style: 2, label: "-10s", custom_id: "music:seekback" },
                                    { type: 2, style: 2, label: "+10s", custom_id: "music:seekfwd" },
                                    { type: 2, style: 2, label: "Vol -", custom_id: "music:volumedown" },
                                    { type: 2, style: 2, label: "Vol +", custom_id: "music:volumeup" },
                                    { type: 2, style: 2, label: "Clear Filters", custom_id: "music:filterclear" }
                                ]
                            },
                        {
                                type: 1,
                                components: [{
                                    type: 3,
                                    custom_id: "music:filter",
                                    placeholder: "Select an audio filter",
                                    min_values: 1,
                                    max_values: 1,
                                    options: filterPresets.order
                                        .filter((key) => key !== "clear")
                                        .map((key) => ({
                                            label: filterPresets.presets[key].label,
                                            value: key,
                                            description: `Apply the ${filterPresets.presets[key].label} preset`
                                        }))
                                }]
                            },
                        { type: 10, content: "-# Hint: Join the player's voice channel to use these controls." }
                    ]
                    }
                ]
            });
        }
        case "queue": {
            const { buildQueuePayload } = require("../../../commands/interaction/music/queue");
            const requesterId = interaction.member?.id || interaction.user?.id;
            const payload = buildQueuePayload(client, player, 1, requesterId);
            return interaction.createMessage({ ...payload, flags: payload.flags | 64 });
        }
        case "shuffle": {
            try {
                player.queue.shuffle();
            } catch {}
            return interaction.createMessage(ephemeralPanel("Queue shuffled", "The upcoming queue order has been shuffled."));
        }
        case "filter":
        case "filterclear": {
            const key = action === "filterclear" ? "clear" : interaction.data.values?.[0];
            const preset = filterPresets.presets[key];
            if (!preset) {
                return interaction.createMessage(ephemeralPanel("Filter unavailable", "That filter preset is no longer available."));
            }

            await preset.apply(player);
            await updateNowPlayingMessage(client, player, interaction.message);
            return interaction.createMessage(ephemeralPanel(
                key === "clear" ? "Filters cleared" : "Filter applied",
                key === "clear" ? "All audio filters were cleared." : `Now using **${preset.label}**.`,
                responseEmojis.filter
            ));
        }
        case "seekback":
        case "seekfwd": {
            const track = player.queue.current;
            if (!track) {
                return interaction.createMessage(ephemeralPanel("Nothing playing", "There's no track to seek in."));
            }
            if (!track.info.isSeekable) {
                return interaction.createMessage(ephemeralPanel("Can't seek", "This track doesn't support seeking (e.g. a livestream)."));
            }
            const delta = action === "seekfwd" ? 10_000 : -10_000;
            const target = Math.min(Math.max(player.position + delta, 0), track.info.duration);
            await player.seek(target);
            return interaction.createMessage(ephemeralPanel("Seeked", `Now at \`${formatDuration(target)}\`.`));
        }
        case "volumeup":
        case "volumedown": {
            const delta = action === "volumeup" ? 10 : -10;
            const level = Math.min(Math.max(player.volume + delta, 0), 150);
            await player.setVolume(level);
            setVolume(interaction.guildID, level);
            await updateNowPlayingMessage(client, player, interaction.message);
            const status = level === 0
                ? responseEmojis.volumeMute
                : action === "volumedown" ? responseEmojis.volumeDown : responseEmojis.volumeUp;
            return interaction.createMessage(ephemeralPanel("Volume updated", `Volume is now \`${level}%\`.`, status));
        }
        case "lyrics": {
            const track = player.queue.current;
            if (!track) {
                return interaction.createMessage(ephemeralPanel("Nothing playing", "There's no track to fetch lyrics for."));
            }
            const lyrics = await fetchLyrics(track.info.title, track.info.author);
            return interaction.createMessage(
                ephemeralPanel(
                    `Lyrics — ${truncate(track.info.title, 50)}`,
                    lyrics ? truncate(lyrics, 3800) : "No lyrics found for this track."
                )
            );
        }
    }

    try {
        await interaction.acknowledge?.();
    } catch {}
}
