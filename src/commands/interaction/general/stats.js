"use strict";
const responseEmojis = require("../../../settings/emoji");

const os = require("node:os");
const config = require("../../../settings/config");

const TABS = [
    { id: "overview", label: "Overview" },
    { id: "system", label: "System" },
    { id: "team", label: "Team" }
];

const MAX_SHARD_LINES = 12;

function packageVersion(name) {
    try {
        return require(`${name}/package.json`).version;
    } catch {
        return "unknown";
    }
}

function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
    const units = ["B", "KB", "MB", "GB", "TB"];
    const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

function formatUptime(totalSeconds) {
    const parts = [];
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds / 3600) % 24);
    const minutes = Math.floor((totalSeconds / 60) % 60);
    if (days) parts.push(`${days}d`);
    if (hours) parts.push(`${hours}h`);
    if (minutes) parts.push(`${minutes}m`);
    parts.push(`${Math.floor(totalSeconds % 60)}s`);
    return parts.join(" ");
}

function formatNumber(value) {
    return Number(value || 0).toLocaleString("en-US");
}

function formatPing(value) {
    return Number.isFinite(value) ? `${Math.round(value)}ms` : "n/a";
}

function collectData(client) {
    const guilds = [...client.guilds.values()];
    const shards = [...client.shards.values()];
    const players = client.lavalink?.players ? [...client.lavalink.players.values()] : [];
    const nodes = client.lavalink?.nodeManager?.nodes ? [...client.lavalink.nodeManager.nodes.values()] : [];

    const guildsPerShard = new Map();
    for (const guild of guilds) {
        const shardId = guild.shard?.id ?? 0;
        guildsPerShard.set(shardId, (guildsPerShard.get(shardId) || 0) + 1);
    }

    const latencies = shards.map((shard) => shard.latency).filter((latency) => Number.isFinite(latency));

    return {
        shards,
        players,
        nodes,
        guildsPerShard,
        serverCount: guilds.length,
        userCount: guilds.reduce((sum, guild) => sum + (guild.memberCount || 0), 0),
        playingCount: players.filter((player) => player.playing).length,
        pausedCount: players.filter((player) => player.paused).length,
        queuedCount: players.reduce((sum, player) => sum + (player.queue?.tracks?.length || 0), 0),
        averagePing: latencies.length ? latencies.reduce((sum, value) => sum + value, 0) / latencies.length : NaN,
        clusterId: Number(process.env.CLUSTER_ID) || 0,
        clusterCount: Number(process.env.CLUSTER_COUNT) || 1
    };
}

const views = {
    overview(client, data) {
        return [
            [
                `**Servers:** \`${formatNumber(data.serverCount)}\``,
                `**Users:** \`${formatNumber(data.userCount)}\``,
                `**Shards:** \`${data.shards.length}\``,
                `**Cluster:** \`${data.clusterId + 1}/${data.clusterCount}\``
            ].join("\n"),
            [
                `**Players:** \`${data.players.length}\``,
                `**Playing:** \`${data.playingCount}\``,
                `**Paused:** \`${data.pausedCount}\``,
                `**Queued tracks:** \`${formatNumber(data.queuedCount)}\``
            ].join("\n"),
            [
                `**Gateway ping:** \`${formatPing(data.averagePing)}\``,
                `**Uptime:** \`${formatUptime(process.uptime())}\``,
                `**Memory:** \`${formatBytes(process.memoryUsage().rss)}\``
            ].join("\n")
        ];
    },

    system(client, data) {
        const memory = process.memoryUsage();
        const shardLines = data.shards.slice(0, MAX_SHARD_LINES).map((shard) => {
            const status = shard.status ? shard.status[0].toUpperCase() + shard.status.slice(1) : "Unknown";
            return `**#${shard.id}** \`${status}\` - \`${formatPing(shard.latency)}\` - \`${formatNumber(data.guildsPerShard.get(shard.id) || 0)}\` server(s)`;
        });
        if (data.shards.length > MAX_SHARD_LINES) {
            shardLines.push(`-# ...and ${data.shards.length - MAX_SHARD_LINES} more shard(s).`);
        }

        const blocks = [
            [
                `**Cluster ID:** \`${data.clusterId}\` of \`${data.clusterCount}\``,
                `**Process ID:** \`${process.pid}\``,
                `**Process uptime:** \`${formatUptime(process.uptime())}\``,
                `**Heap:** \`${formatBytes(memory.heapUsed)}\` / \`${formatBytes(memory.heapTotal)}\``
            ].join("\n"),
            [
                `**Shards:** \`${data.shards.length}\``,
                shardLines.length ? shardLines.join("\n") : "No shard information is available yet."
            ].join("\n"),
            `**Node.js:** \`${process.version}\`  -  **Eris:**   -  **lavalink-client:** `
        ];

        const cpus = os.cpus();
        const totalMemory = os.totalmem();
        const usedMemory = totalMemory - os.freemem();
        const load = os.platform() === "win32" ? "n/a" : os.loadavg().map((value) => value.toFixed(2)).join(" / ");

        blocks.push(
            [
                `**Platform:** \`${os.platform()} ${os.release()}\``,
                `**Architecture:** \`${os.arch()}\``,
                `**Host uptime:** \`${formatUptime(os.uptime())}\``
            ].join("\n"),
            [
                `**CPU:** \`${cpus[0]?.model?.trim() || "Unknown"}\``,
                `**Cores:** \`${cpus.length}\``,
                `**Load (1/5/15m):** \`${load}\``,
                `**Memory:** \`${formatBytes(usedMemory)}\` / \`${formatBytes(totalMemory)}\` (\`${((usedMemory / totalMemory) * 100).toFixed(1)}%\`)`
            ].join("\n")
        );

        for (const node of data.nodes) {
            const stats = node.stats || {};
            const cpuLoad = stats.cpu?.lavalinkLoad;
            blocks.push(
                [
                    `**Lavalink \`${node.id}\`** - ${node.connected ? "Connected" : "Disconnected"}`,
                    `Players \`${stats.players ?? 0}\` (playing \`${stats.playingPlayers ?? 0}\`) - CPU \`${Number.isFinite(cpuLoad) ? `${(cpuLoad * 100).toFixed(1)}%` : "n/a"}\``,
                    `Memory \`${formatBytes(stats.memory?.used)}\` - Uptime \`${formatUptime((stats.uptime || 0) / 1000)}\` - Ping \`${formatPing(node.heartBeatPing)}\``
                ].join("\n")
            );
        }

        return blocks;
    },

    team() {
        return [
            [
                "> **Project Owner:** [@Delta](https://discord.com/users/790430603421810699)\n\n",
                "> **Lead Developer:** [@Sanju](https://discord.com/users/767627396886560780)\n\n",
                "> **Project Manager:** [@Hikku](https://discord.com/users/1093112535621849138)\n\n",
                "> **Creative Director:** [@Bright](https://discord.com/users/706163183798321233)\n\n"
            ].join("\n")
        ];
    }
};

function accentColor() {
    const parsed = parseInt(String(config.embedColor || "").replace("#", ""), 16);
    return Number.isFinite(parsed) ? parsed : 0x5865F2;
}

function buildPayload(client, categoryId, userId) {
    const tab = TABS.find((entry) => entry.id === categoryId) || TABS[0];
    const blocks = views[tab.id](client, collectData(client));

    const body = [];
    blocks.forEach((content, index) => {
        body.push({ type: 10, content });
    });

    const avatarUrl = client.user?.dynamicAvatarURL?.("png", 128) || client.user?.avatarURL;
    const headerText = { type: 10, content: "## **Statistics**" };

    return { flags: 32768, components: [{ type: 17, components: [
            avatarUrl ? { type: 9, components: [headerText], accessory: { type: 11, media: { url: avatarUrl } } } : headerText,
            { type: 14, divider: true, spacing: 1 },
            { type: 10, content: `${responseEmojis.info} ${tab.label} statistics.` },
            ...body,
            { type: 1, components: TABS.map(entry => ({ type: 2, style: entry.id === tab.id ? 1 : 2, label: entry.label, custom_id: `stats:${entry.id}:${userId}`, disabled: entry.id === tab.id })) },
            { type: 10, content: `-# Hint: ${tab.id === "system" ? "Use `/ping` to measure current service latency." : tab.id === "team" ? "Select Overview to return to live statistics." : "Select System for shard health, memory use, and audio node details."}` }
        ] }] };
}

async function handleButton(client, interaction, customId) {
    const [, category, ownerId] = customId.split(":");
    const actorId = interaction.member?.id || interaction.user?.id;

    if (actorId !== ownerId) {
        return interaction.createMessage({
            flags: 32768 | 64,
            components: [
                {
                    type: 17,
                    components: [
                        { type: 10, content: "## **Not your panel**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.error} Run the stats command yourself to use these buttons.` },
                        { type: 10, content: "-# Hint: Check the arguments for `/stats` in `/help`." }
                    ]
                }
            ]
        });
    }

    return interaction.editParent(buildPayload(client, category, ownerId));
}

module.exports = {
    data: { name: "stats", description: "Show bot statistics: cluster, shards, servers, users, players and host." },
    buildPayload,
    handleButton,

    async execute(client, interaction) {
        const userId = interaction.member?.id || interaction.user?.id;
        const { scheduleInteractionTimeout } = require("../../../functions/core/interactionTimeout");
        await interaction.createMessage(buildPayload(client, "overview", userId));
        scheduleInteractionTimeout(interaction, "stats");
    }
};

