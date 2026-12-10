"use strict";
const { trialDb } = require("../../database/helpers/noPrefixTrials");
const { configured } = require("../../database/mongoDocumentDb");
const { getMusicSettings } = require("../../database/helpers/musicSettings");
const { voiceCheck } = require("../core/permissions");
const config = require("../../settings/config");

const namePattern = /^[a-z0-9_-]{1,32}$/i;
const usage = "Use playlist create <name>, add <name> <song or URL>, addcurrent <name>, edit <name> <new-name>, load <name>, delete <name>, or list [page].";
async function playlist(client, guildId, channelId, member, user, action, name, value) {
    if (!configured()) return "Playlist storage requires the shared MongoDB connection.";
    if (!["create","delete","add","addcurrent","edit","load","list"].includes(action)) return usage;
    const db = await trialDb(process.env.MONGODB_NAMESPACE || "deltaweb");
    const lists = db.collection("playlists");
    await lists.createIndex({ userId: 1, name: 1 }, { unique: true });
    if (action === "list") {
        const page = Number(name || 1);
        if (!Number.isSafeInteger(page) || page < 1 || page > 100000) return "Choose a valid page number.";
        const rows = await lists.find({ userId: user.id }).project({ name: 1, size: { $size: "$tracks" } }).sort({ name: 1 }).skip((page-1)*20).limit(21).toArray();
        if (!rows.length) return "No playlists on this page.";
        return rows.slice(0,20).map(row => row.name + " (" + row.size + " tracks)").join("\n") + (rows.length > 20 ? "\nNext: playlist list " + (page+1) : "");
    }
    if (!namePattern.test(name || "")) return "Use a playlist name of 1-32 letters, numbers, underscores or hyphens.";
    const filter = { userId: user.id, name: name.toLowerCase() };
    const missing = "Playlist not found.";
    try {
        if (action === "create") { await lists.insertOne({ ...filter, tracks: [] }); return "Created " + filter.name + "."; }
        if (action === "delete") return (await lists.deleteOne(filter)).deletedCount ? "Playlist deleted." : missing;
        if (action === "edit") {
            if (!namePattern.test(value || "")) return "Supply a valid new playlist name.";
            return (await lists.updateOne(filter, { $set: { name: value.toLowerCase() } })).matchedCount ? "Playlist renamed." : missing;
        }
    } catch (err) { if (err.code === 11000) return "You already have a playlist with that name."; throw err; }
    let player = client.lavalink.getPlayer(guildId);
    if (action === "addcurrent" || action === "load") {
        if (!member) return "Join a voice channel in a server first.";
        const check = voiceCheck(client.guilds.get(guildId), member, player?.voiceChannelId);
        if (!check.ok) return check.reason;
        if (action === "addcurrent") {
            const info = player?.queue.current?.info;
            if (!info) return "There is no current track.";
            value = info.uri || [info.title, info.author].filter(Boolean).join(" ");
        } else {
            const saved = await lists.findOne(filter);
            if (!saved) return missing;
            if (!saved.tracks.length) return "This playlist is empty.";
            const settings = getMusicSettings(guildId);
            player ||= client.lavalink.createPlayer({ guildId, voiceChannelId: check.channelId, textChannelId: channelId, selfDeaf: true, volume: settings.volume });
            if (!player.connected) await player.connect();
            let count = 0;
            for (const query of saved.tracks) {
                let result;
                try { result = await player.search({ query, source: settings.search_source || config.playerOptions.defaultSearchPlatform }, user); }
                catch { continue; }
                if (!result?.tracks?.length) continue;
                await player.queue.add(result.tracks[0]);
                if (++count === 1 && !player.playing && !player.paused) await player.play();
            }
            return "Queued " + count + " of " + saved.tracks.length + " tracks.";
        }
    }
    if (!value?.trim() || value.length > 1024) return "Supply a song name or URL up to 1024 characters.";
    const result = await lists.updateOne({ ...filter, "tracks.99": { $exists: false } }, { $push: { tracks: value.trim() } });
    return result.matchedCount ? "Track added." : "Playlist missing or full (100 tracks).";
}
module.exports = { playlist };
