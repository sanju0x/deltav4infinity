"use strict";
const { trialDb } = require("./noPrefixTrials");
const { configured } = require("../mongoDocumentDb");
const logger = require("../../functions/core/logger");
const { createHash } = require("node:crypto");

const sharedDb = () => trialDb(process.env.MONGODB_NAMESPACE || "deltaweb");
const localBlacklist = () => require("../db");
function identity(kind, entity, id) {
    return { kind, id, name: entity?.globalName || entity?.username || entity?.name || id,
        username: entity?.username || "", image: entity?.avatarURL || entity?.iconURL || "" };
}
async function blocked(userId, guildId) {
    const keys = [`user:${userId}`, `server:${guildId}`];
    if (!configured()) return !!localBlacklist().prepare("SELECT 1 FROM blacklist WHERE key IN (?, ?)").get(...keys);
    return !!await (await sharedDb()).collection("bot_blacklist").findOne({ _id: { $in: keys } }, { projection: { _id: 1 } });
}
async function manage(action, kind, id, profile, page = 1) {
    const key = `${kind}:${id}`;
    const offset = (page - 1) * 20;
    if (!configured()) {
        const db = localBlacklist();
        if (action === "list") return db.prepare("SELECT profile FROM blacklist WHERE key LIKE ? ORDER BY key LIMIT 20 OFFSET ?").all((kind || "") + "%", offset).map(row => JSON.parse(row.profile));
        if (action === "remove") return db.prepare("DELETE FROM blacklist WHERE key = ?").run(key);
        return db.prepare("INSERT OR REPLACE INTO blacklist VALUES (?, ?)").run(key, JSON.stringify(profile));
    }
    const list = (await sharedDb()).collection("bot_blacklist");
    if (action === "list") return list.find(kind ? { kind } : {}).sort({ _id: 1 }).skip(offset).limit(20).toArray();
    if (action === "remove") return list.deleteOne({ _id: key });
    return list.updateOne({ _id: key }, { $set: { ...profile, ...(profile.name === id ? { lookupAfter: new Date() } : {}) } }, { upsert: true });
}
let minute;
const counts = new Map();
function observe(client, user, guildId, command) {
    if (!configured() || !user) return;
    const bucket = Math.floor(Date.now() / 60000);
    if (bucket !== minute) { minute = bucket; counts.clear(); }
    const profiles = [identity("user", user, user.id)];
    if (guildId) profiles.push(identity("server", client.guilds.get(guildId), guildId));
    const flags = profiles.filter(profile => {
        const key = profile.kind + ":" + profile.id;
        const n = (counts.get(key) || 0) + 1;
        counts.set(key, n);
        return n === (profile.kind === "user" ? 30 : 150);
    });
    if (!command && !flags.length) return;
    void sharedDb().then(async db => {
        const writes = [];
        if (command) writes.push(rank(db, [...profiles, { kind: "command", id: command, name: command }]));
        if (command) writes.push(personalUsage(db, user.id, "command", command, command));
        for (const profile of flags) writes.push(db.collection("bot_flags").updateOne({ _id: profile.kind + ":" + profile.id }, {
            $set: { ...profile, lastSeen: new Date(), reason: (profile.kind === "user" ? 30 : 150) + " bot requests in one minute" }, $inc: { occurrences: 1 }
        }, { upsert: true }));
        await Promise.all(writes);
    }).catch(error => logger.error("Bot activity recording failed:", error.message));
}
async function resolveBlacklistProfiles(client) {
    const entries = (await sharedDb()).collection("bot_blacklist");
    for (let i = 0; i < 10; i++) {
        const row = await entries.findOneAndUpdate({ lookupAfter: { $lte: new Date() } },
            { $set: { lookupAfter: new Date(Date.now() + 3600000) } }, { sort: { lookupAfter: 1 }, returnDocument: "after" });
        if (!row) return;
        const entity = row.kind === "user"
            ? client.users.get(row.id) || await client.getRESTUser(row.id).catch(() => null)
            : client.guilds.get(row.id) || await client.getRESTGuild(row.id).catch(() => null);
        if (entity) await entries.updateOne({ _id: row._id, lookupAfter: row.lookupAfter },
            { $set: identity(row.kind, entity, row.id), $unset: { lookupAfter: "" } });
    }
}
function rank(db, profiles) {
    return db.collection("bot_usage").bulkWrite(profiles.map(profile => ({ updateOne: {
        filter: { _id: profile.kind + ":" + profile.id }, update: { $set: profile, $inc: { count: 1 } }, upsert: true
    } })));
}
function personalUsage(db, userId, kind, key, name) {
    return db.collection("personal_usage").updateOne({ _id: userId + ":" + kind + ":" + key },
        { $set: { userId, kind, name }, $inc: { count: 1 } }, { upsert: true });
}
function played(track) {
    const info = track?.info;
    if (!configured() || !info?.title) return;
    const name = [info.title, info.author].filter(Boolean).join(" — ");
    const id = createHash("sha256").update(JSON.stringify([info.sourceName, info.identifier || name])).digest("hex");
    void sharedDb().then(db => Promise.all([rank(db, [{ kind: "song", id, name }]),
        track.requester?.id && !track.requester.bot && personalUsage(db, track.requester.id, "song", id, name)])).catch(error => logger.error("Song analytics failed:", error.message));
}
module.exports = { blocked, manage, identity, observe, played, resolveBlacklistProfiles };
