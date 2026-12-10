"use strict";

const { getMusicSettings } = require("../../database/helpers/musicSettings");
const logger = require("../core/logger");

const DEFAULT_LIMIT = 5;
const SOURCE_ALIASES = {
    spotify: "spotify",
    deezer: "deezer",
    yandex: "yandex",
    yandexmusic: "yandex",
    vk: "vk",
    vkmusic: "vk",
    tidal: "tidal",
    qobuz: "qobuz",
    jiosaavn: "jiosaavn",
    youtube: "youtube"
};

function identifier(track) {
    return String(track?.info?.identifier || "").trim();
}

function sourceName(track) {
    return SOURCE_ALIASES[String(track?.info?.sourceName || "").toLowerCase()] || "";
}

function recommendationRequests(track) {
    const id = identifier(track);
    const source = sourceName(track);
    const isrc = String(track?.info?.isrc || track?.pluginInfo?.isrc || "").trim();
    const requests = [];

    if (id) {
        const native = {
            spotify: { source: "sprec", query: `mix:track:${id}` },
            deezer: { source: "dzrec", query: id },
            yandex: { source: "ymrec", query: id },
            vk: { source: "vkrec", query: id },
            tidal: { source: "tdrec", query: id },
            qobuz: { source: "qbrec", query: id },
            jiosaavn: { source: "jsrec", query: id },
            youtube: { query: `https://www.youtube.com/watch?v=${encodeURIComponent(id)}&list=RD${encodeURIComponent(id)}` }
        }[source];
        if (native) requests.push(native);
    }

    // LavaSrc can build a Spotify mix from an ISRC even when the seed came from
    // another provider, which gives Apple Music and mirrored tracks a fallback.
    if (isrc && source !== "spotify") requests.push({ source: "sprec", query: `mix:isrc:${isrc}` });
    return requests;
}

function supportsLavalinkRecommendations(track) {
    return recommendationRequests(track).length > 0;
}

function normalized(value) {
    return String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function trackKeys(track) {
    const keys = [];
    const id = identifier(track);
    if (id) keys.push(`id:${sourceName(track)}:${id}`);
    const metadata = `${normalized(track?.info?.author)}:${normalized(track?.info?.title)}`;
    if (metadata !== ":") keys.push(`meta:${metadata}`);
    return keys;
}

function knownTrackKeys(player, seedTrack) {
    const tracks = [
        seedTrack,
        player.queue?.current,
        ...(player.queue?.tracks || []),
        ...(player.queue?.previous || [])
    ];
    return new Set(tracks.flatMap(trackKeys));
}

function uniqueRecommendations(tracks, excluded, limit) {
    const selected = [];
    const seen = new Set(excluded);
    for (const track of tracks || []) {
        if (!track?.info || track.info.isStream) continue;
        const keys = trackKeys(track);
        if (!keys.length || keys.some((key) => seen.has(key))) continue;
        selected.push(track);
        keys.forEach((key) => seen.add(key));
        if (selected.length >= limit) break;
    }
    return selected;
}

async function getLavalinkRecommendations(player, lastPlayedTrack, limit = DEFAULT_LIMIT) {
    const seedTrack = lastPlayedTrack || player.get("lastPlayedTrack") || player.queue?.current;
    const requests = recommendationRequests(seedTrack);
    if (!requests.length) return [];

    const excluded = knownTrackKeys(player, seedTrack);
    const requester = seedTrack?.requester;
    for (const request of requests) {
        try {
            const result = await player.search(request, requester);
            const tracks = uniqueRecommendations(result?.tracks, excluded, limit);
            if (tracks.length) return tracks;
        } catch (error) {
            logger.debug(`Autoplay source ${request.source || "youtube-mix"} failed in guild ${player.guildId}: ${error.message}`);
        }
    }
    return [];
}

/** Called by lavalink-client when playback reaches an empty queue. */
async function nativeAutoPlayFunction(player, lastPlayedTrack) {
    if (!getMusicSettings(player.guildId).autoplay || player.get("autoplayLoading")) return;

    player.set("autoplayLoading", true);
    try {
        const tracks = await getLavalinkRecommendations(player, lastPlayedTrack);
        // A user may have queued music while the recommendation request was running.
        if (!getMusicSettings(player.guildId).autoplay || player.queue.tracks.length) return;
        if (tracks.length) player.queue.add(tracks);
    } finally {
        player.set("autoplayLoading", false);
    }
}

module.exports = {
    getLavalinkRecommendations,
    nativeAutoPlayFunction,
    recommendationRequests,
    supportsLavalinkRecommendations,
    uniqueRecommendations
};
