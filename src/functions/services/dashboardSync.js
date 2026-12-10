"use strict";
const { configured, getDb } = require("../../database/mongoDocumentDb");
const { randomUUID } = require("node:crypto");
const { MUSIC_SOURCES, imageUrl } = require("../ui/dashboardConfig");
const { displayNameStylePayload } = require("../ui/displayNameStyle");
const { getMusicSettings, setSearchSource } = require("../../database/helpers/musicSettings");
const { disabledCommands } = require("../../database/helpers/guildSettings");
const localDb = require("../../database/db");
const logger = require("../core/logger");
const { runtimeSnapshot } = require("./runtimeSnapshot");

async function downloadImage(value) {
    if (!value) return null;
    const url = imageUrl(value);
    const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error("Could not download profile image. Check the image link.");
    const type = response.headers.get("content-type")?.split(";")[0].trim();
    if (!["image/png", "image/jpeg", "image/gif", "image/webp"].includes(type)) throw new Error("Profile images must be PNG, JPEG, GIF or WebP.");
    const limit = 8 * 1024 * 1024;
    if (Number(response.headers.get("content-length")) > limit) { await response.body?.cancel(); throw new Error("Profile images must be smaller than 8 MB."); }
    const chunks = []; let size = 0;
    for await (const chunk of response.body) {
        size += chunk.length;
        if (size > limit) throw new Error("Profile images must be smaller than 8 MB.");
        chunks.push(Buffer.from(chunk));
    }
    return `data:${type};base64,${Buffer.concat(chunks).toString("base64")}`;
}

// Eris 0.18 predates server profile fields. Send them to the current-member endpoint.
async function editServerProfile(client, guildId, config) {
    const enabled = config.customBot;
    const avatar = enabled ? await downloadImage(config.avatar) : null;
    const banner = enabled ? await downloadImage(config.banner) : null;
    return client.requestHandler.request("PATCH", `/guilds/${guildId}/members/@me`, true, {
        nick: enabled ? config.nickname || null : null,
        bio: enabled ? config.bio || null : null, avatar, banner,
        ...displayNameStylePayload(enabled ? config : {}),
        reason: "Updated Delta's server profile"
    });
}

function commandNames(client) {
    return [...new Set([...client.messageCommands.values(), ...client.interactionCommands.values()]
        .filter((command) => !command.ownerOnly && !command.devOnly && !["developer", "general", "settings", "utility", "music"].includes(command.category))
        .map((command) => command.data?.name || command.name))].sort();
}

function startDashboardSync(client) {
    if (!configured()) {
        logger.warn("Dashboard server sync disabled: set MONGODB_URI in the bot's .env or deployment environment to the same MongoDB cluster as Deltaweb, and match MONGODB_NAMESPACE (default: deltaweb). Legacy MYSQL_* settings do not enable sync.");
        return;
    }
    let indexed = false, running = false, published = false;
    const applied = new Map();
    const attempted = new Map();
    const instanceId = randomUUID();
    async function tick() {
        if (running) return;
        running = true;
        try {
            const db = getDb(process.env.MONGODB_NAMESPACE || "deltaweb");
            try {
                const snapshot = runtimeSnapshot(client);
                await db.collection("bot_runtime").updateOne({ _id: snapshot.cluster }, { $set: snapshot }, { upsert: true });
            } catch (error) { logger.error("Runtime monitor sync failed:", error.message); }
            if (!client.ready) return;
            if (!indexed) {
                try {
                    await db.collection("bot_guilds").createIndex({ guildId: 1 }, { unique: true });
                    await db.collection("server_configs").createIndex({ guildId: 1 }, { unique: true });
                    indexed = true;
                } catch (error) {
                    // A legacy index conflict must not prevent server heartbeats.
                    logger.error("Dashboard index setup failed; continuing server sync:", error.message);
                }
            }
            const guilds = [...client.guilds.values()];
            const ids = guilds.map((guild) => guild.id);
            const commands = commandNames(client);
            const operations = [];
            for (const guild of guilds) {
                try {
                    const bot = guild.members?.get(client.user?.id);
                    const canAssignRoles = bot?.permissions.has("manageRoles") || bot?.permissions.has("administrator");
                    const topPosition = bot ? Math.max(0, ...bot.roles.map(id => guild.roles.get(id)?.position || 0)) : 0;
                    const presence = {
                        guildId: guild.id, botId: client.user.id, name: guild.name, image: guild.iconURL || "", seenAt: new Date(), instanceId,
                        commands, configurableCommands: commands,
                        channels: Array.from(guild.channels?.values() || []).filter(channel => [0, 5].includes(channel.type)).map(({ id, name }) => ({ id, name })),
                        memberCount: guild.memberCount || 0,
                        roles: Array.from(guild.roles?.values() || []).filter(role => !role.managed && role.id !== guild.id)
                            .sort((a, b) => b.position - a.position)
                            .map(({ id, name, position }) => ({ id, name, position, assignable: !!canAssignRoles && position < topPosition })),
                        assignableRoles: Array.from(guild.roles?.values() || []).filter(role => canAssignRoles && role.position < topPosition && !role.managed && role.id !== guild.id).map(({ id, name }) => ({ id, name })),
                        emojis: (guild.emojis || []).map(({ id, name, animated }) => ({ id, name, animated })),
                        source: getMusicSettings(guild.id).search_source, disabledCommands: disabledCommands(guild.id)
                    };
                    operations.push({ updateOne: { filter: { guildId: guild.id }, update: { $set: presence }, upsert: true } });
                } catch (error) {
                    logger.error(`Dashboard server snapshot failed for ${guild.id}:`, error.message);
                }
            }
            // A failed write for one server must not stop the remaining servers.
            if (operations.length) await db.collection("bot_guilds").bulkWrite(operations, { ordered: false });
            // A leave makes the previous heartbeat unavailable immediately.
            await db.collection("bot_guilds").deleteMany({ instanceId, guildId: { $nin: ids } });
            if (!published) {
                logger.success(`Dashboard sync connected: published ${operations.length} server(s) to ${process.env.MONGODB_NAMESPACE || "deltaweb"}.bot_guilds.`);
                published = true;
            }
            for (const id of applied.keys()) if (!client.guilds.has(id)) { applied.delete(id); attempted.delete(id); }
            if (!ids.length) return;
            const rules = await db.collection("tripwires").find({ _id: { $in: ids } }).toArray();
            for (const rule of rules) {
                try { await require("../moderation/tripwire").applyRule(client, rule._id, rule.channelId, rule.action); }
                catch (error) { logger.error("Could not apply tripwire for " + rule._id, error.message); }
            }
            const collection = db.collection("server_configs");
            const configs = await collection.find({ guildId: { $in: ids } }).toArray();
            for (const config of configs) {
                async function logSync(title) {
                    try {
                        await db.collection("site_activity").insertOne({ category: "Dashboard", title, userId: config.updatedBy, guildId: config.guildId, createdAt: new Date() });
                    } catch { logger.error("Could not record dashboard sync activity."); }
                }
                try {
                    if (applied.get(config.guildId) !== config.revision) {
                        if (!MUSIC_SOURCES.some((source) => source.value === config.source)) throw new Error("Unsupported music source.");
                        setSearchSource(config.guildId, config.source);
                        require("../ui/greetings").saveGreetings(config.guildId, config.greetings);
                        if (config.moderation) require("../moderation/automod").saveModeration(config.guildId, config.moderation);
                        const localUtility = disabledCommands(config.guildId).filter(name =>
                            (client.interactionCommands.get(name) || client.messageCommands.get(name))?.category === "utility");
                        const values = (config.disabledCommands || []).filter((name) => commands.includes(name));
                        localDb.prepare("INSERT OR IGNORE INTO guild_settings (guild_id) VALUES (?)").run(config.guildId);
                        localDb.prepare("UPDATE guild_settings SET disabled_commands = ? WHERE guild_id = ?").run(JSON.stringify([...localUtility, ...new Set(values)]), config.guildId);
                        applied.set(config.guildId, config.revision);
                    }
                    if (config.appliedRevision === config.revision || attempted.get(config.guildId) === config.revision) continue;
                    if (config.customBot || config.profileApplied) {
                        await editServerProfile(client, config.guildId, config);
                        // This records actual Discord state even if a newer desired revision
                        // arrived during the request. A following disable must reset it.
                        await collection.updateOne({ guildId: config.guildId }, { $set: { profileApplied: !!config.customBot } });
                    }
                    const appliedResult = await collection.updateOne({ guildId: config.guildId, revision: config.revision, appliedRevision: { $ne: config.revision } }, { $set: {
                        appliedRevision: config.revision, status: "applied", error: null, appliedAt: new Date()
                    } });
                    if (appliedResult.modifiedCount) await logSync("Applied server settings");
                } catch (error) {
                    const failure = await collection.updateOne({ guildId: config.guildId, revision: config.revision, status: { $ne: "error" } }, { $set: { status: "error",
                        error: `Could not apply all settings. Check image links, display name style and Delta's Change Nickname permission, then save again. ${String(error.message).slice(0, 200)}` } });
                    if (failure.modifiedCount) await logSync("Bot could not apply settings");
                    attempted.set(config.guildId, config.revision);
                }
            }
        } catch (error) { logger.error("Dashboard sync failed:", error.message); }
        finally { running = false; }
    }
    client.once("ready", () => void tick());
    client.on("guildCreate", () => void tick());
    client.on("guildDelete", () => void tick());
    const timer = setInterval(tick, 15000);
    timer.unref();
    return timer;
}
module.exports = { startDashboardSync, downloadImage, editServerProfile, commandNames };
