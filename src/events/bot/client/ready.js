"use strict";

const logger = require("../../../functions/core/logger");
const { restoreTwentyFourSevenPlayers, startTwentyFourSevenWatchdog } = require("../../../functions/music/twentyFourSeven");
const { buildApplicationCommandPayload } = require("../../../handler/commandHandler");

function compact(value) {
    if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(value >= 10_000_000 ? 0 : 1).replace(/\.0$/, "")}M`;
    if (value >= 1_000) return `${(value / 1_000).toFixed(value >= 10_000 ? 0 : 1).replace(/\.0$/, "")}K`;
    return String(value);
}

async function totals(client) {
    return { guilds: client.guilds.size, users: [...client.guilds.values()].reduce((sum, guild) => sum + (guild.memberCount || 0), 0), shards: client.shards.size };
}

async function refreshStatus(client) {
    const data = await totals(client);
    const statuses = [
        `Helping ${compact(data.guilds)} servers`,
        `Handling ${compact(data.users)} users`,
        `Running on ${data.shards} shards`,
        `Helping ${compact(data.users)} users in ${compact(data.guilds)} servers`
    ];
    client.editStatus("online", { name: statuses[Math.floor(Math.random() * statuses.length)], type: 0 });
}

module.exports = {
    name: "ready",
    once: true,
    async execute(client) {
        if (require("../../../database/mongoDocumentDb").configured()) {
            const { resolveBlacklistProfiles } = require("../../../database/helpers/botActivity");
            const refreshProfiles = () => resolveBlacklistProfiles(client).catch(error => logger.error("Blacklist identity lookup failed:", error.message));
            const { trialDb } = require("../../../database/helpers/noPrefixTrials");
            const { listNoPrefixUsers } = require("../../../database/helpers/noPrefixUsers");
            let published;
            async function publishAccess() {
                const ids = listNoPrefixUsers().map(row => row.user_id).sort();
                const signature = JSON.stringify(ids);
                if (signature === published) return;
                const db = await trialDb(process.env.MONGODB_NAMESPACE || "deltaweb");
                await db.collection("bot_access").updateOne({ _id: "no-prefix" }, { $set: { users: ids } }, { upsert: true });
                published = signature;
            }
            const sync = () => publishAccess().catch(error => logger.error("No-prefix sync failed:", error.message));
            void sync();
            setInterval(sync, 15000).unref();
            void refreshProfiles();
            setInterval(refreshProfiles, 30000).unref();
        }
        logger.success(`Logged in as ${client.user.username}#${client.user.discriminator} (${client.user.id})`);

        client.restore247Ready = true;
        await client.lavalink.init({ id: client.user.id, username: client.user.username });
        await restoreTwentyFourSevenPlayers(client);
        startTwentyFourSevenWatchdog(client);

        await refreshStatus(client);
        setInterval(() => void refreshStatus(client), 45_000).unref();

        try {
            const payload = buildApplicationCommandPayload(client);
            await client.bulkEditCommands(payload);
            logger.success(`Registered ${payload.length} global slash command(s).`);
        } catch (err) {
            logger.error("Failed to register slash commands on startup:", err);
        }
    }
};
