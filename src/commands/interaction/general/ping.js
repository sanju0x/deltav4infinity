"use strict";
const responseEmojis = require("../../../settings/emoji");

const { performance } = require("node:perf_hooks");
const db = require("../../../database/db");
const config = require("../../../settings/config");

const MAX_SHARD_LINES = 10;

function timeSync(fn) {
    const start = performance.now();
    try {
        fn();
        return performance.now() - start;
    } catch {
        return NaN;
    }
}

async function timeAsync(fn) {
    const start = performance.now();
    try {
        await fn();
        return performance.now() - start;
    } catch {
        return NaN;
    }
}

function formatMs(value) {
    if (!Number.isFinite(value)) return "n/a";
    if (value < 10) return `${value.toFixed(2)}ms`;
    return `${Math.round(value)}ms`;
}

function rate(value) {
    if (!Number.isFinite(value)) return "Unknown";
    if (value < 100) return "Excellent";
    if (value < 200) return "Good";
    if (value < 400) return "Fair";
    return "Poor";
}

function withRating(value) {
    return `\`${formatMs(value)}\` - ${rate(value)}`;
}

function accentFor(worst) {
    if (!Number.isFinite(worst)) return parseInt(String(config.embedColor || "5865F2").replace("#", ""), 16) || 0x5865F2;
    if (worst < 200) return 0x57F287;
    if (worst < 400) return 0xFEE75C;
    return 0xED4245;
}

async function buildPayload(client, context) {
    const rest = await timeAsync(() => client.getSelf());
    const restAverage = client.requestHandler?.latencyRef?.latency;
    const database = timeSync(() => db.prepare("SELECT 1").get());

    const shards = [...client.shards.values()];
    const currentShardId = context.guildId ? client.guildShardMap[context.guildId] : 0;
    const currentShard = client.shards.get(currentShardId ?? 0);
    const wsCurrent = currentShard?.latency;

    const latencies = shards.map((shard) => shard.latency).filter((latency) => Number.isFinite(latency));
    const average = latencies.length ? latencies.reduce((sum, value) => sum + value, 0) / latencies.length : NaN;
    const best = latencies.length ? Math.min(...latencies) : NaN;
    const worstShard = latencies.length ? Math.max(...latencies) : NaN;

    const shardLines = shards.slice(0, MAX_SHARD_LINES).map((shard) => {
        const status = shard.status ? shard.status[0].toUpperCase() + shard.status.slice(1) : "Unknown";
        const marker = shard.id === currentShard?.id ? " (this server)" : "";
        return `-# - #${shard.id} \`${formatMs(shard.latency)}\` - ${status}${marker}`;
    });
    if (shards.length > MAX_SHARD_LINES) {
        shardLines.push(`-# ...and ${shards.length - MAX_SHARD_LINES} more shard(s).`);
    }

    const nodes = client.lavalink?.nodeManager?.nodes ? [...client.lavalink.nodeManager.nodes.values()] : [];
    const nodeLines = nodes.map((node) => `-# - Lavalink \`${node.id}\`: \`${formatMs(node.heartBeatPing)}\` - ${node.connected ? "Connected" : "Disconnected"}`);

    const worst = Math.max(...[context.roundtripMs, rest, wsCurrent].filter((value) => Number.isFinite(value)), -Infinity);

    const latencyBlock = [
        `-# - ${context.roundtripLabel}: ${withRating(context.roundtripMs)}`,
        `-# - *REST API (GET /users/@me): ${withRating(rest)}*`,
        Number.isFinite(restAverage) ? `-# - REST average: \`${formatMs(restAverage)}\`` : null,
        `-# - WebSocket (shard #${currentShard?.id ?? 0}): ${withRating(wsCurrent)}`,
        `-# - Event delay: \`${formatMs(Math.max(context.eventDelayMs, 0))}\``
    ].filter(Boolean).join("\n");

    const shardBlock = [
        `-# - Shards: \`${shards.length}\` - avg \`${formatMs(average)}\` - best \`${formatMs(best)}\` - worst \`${formatMs(worstShard)}\``,
        ...shardLines
    ].join("\n");

    const serviceBlock = [`-# - Database: \`${formatMs(database)}\``, ...nodeLines].join("\n");

    const avatarUrl = client.user?.dynamicAvatarURL?.("png", 128) || client.user?.avatarURL;
    const headerText = { type: 10, content: "## **Latency**" };

    return { flags: 32768, components: [{ type: 17, components: [
            avatarUrl ? { type: 9, components: [headerText], accessory: { type: 11, media: { url: avatarUrl } } } : headerText,
            { type: 14, divider: true, spacing: 1 },
            { type: 10, content: `${Number.isFinite(worst) && worst >= 400 ? responseEmojis.warn : responseEmojis.info} Overall latency: **${rate(worst)}**.` },
            { type: 10, content: latencyBlock.replace(/^-#\s?/gm, "") },
            { type: 10, content: shardBlock.replace(/^-#\s?/gm, "") },
            { type: 10, content: serviceBlock.replace(/^-#\s?/gm, "") },

            { type: 10, content: "-# Hint: Use `/stats` for bot and player statistics." }
        ] }] };
}

module.exports = {
    data: { name: "ping", description: "Check API roundtrip, websocket, shard and service latency." },
    buildPayload,

    async execute(client, interaction) {
        const start = performance.now();
        await interaction.defer();
        const roundtripMs = performance.now() - start;

        const payload = await buildPayload(client, {
            guildId: interaction.guildID,
            roundtripLabel: "Interaction roundtrip",
            roundtripMs,
            eventDelayMs: Date.now() - interaction.createdAt
        });

        return interaction.createFollowup(payload);
    }
};

