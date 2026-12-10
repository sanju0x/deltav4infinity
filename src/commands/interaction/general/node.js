"use strict";
const responseEmojis = require("../../../settings/emoji");

const config = require("../../../settings/config");

function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
    const units = ["B", "KB", "MB", "GB", "TB"];
    const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

function formatUptime(milliseconds) {
    const seconds = Math.floor((milliseconds || 0) / 1000);
    const days = Math.floor(seconds / 86_400);
    const hours = Math.floor((seconds % 86_400) / 3_600);
    const minutes = Math.floor((seconds % 3_600) / 60);
    const parts = [];
    if (days) parts.push(`${days}d`);
    if (hours) parts.push(`${hours}h`);
    if (minutes) parts.push(`${minutes}m`);
    parts.push(`${seconds % 60}s`);
    return parts.join(" ");
}

function formatPing(ping) {
    return Number.isFinite(ping) ? `${Math.round(ping)}ms` : "n/a";
}

function buildPayload(client) {
    const nodes = client.lavalink?.nodeManager?.nodes ? [...client.lavalink.nodeManager.nodes.values()] : [];
    const nodeConfigs = new Map((config.lavalinkNodes || []).map((node) => [node.id, node]));
    const body = nodes.length
        ? nodes.map((node) => {
              const stats = node.stats || {};
              const configured = nodeConfigs.get(node.id);
              const endpoint = configured ? `\`${configured.host}:${configured.port}\`` : "Unavailable";
              const cpu = stats.cpu?.lavalinkLoad;
              return [
                  `**${node.id}** — ${node.connected ? "Connected" : "Disconnected"}`,
                  `-# Players: \`${stats.players ?? 0}\` (playing \`${stats.playingPlayers ?? 0}\`)  •  CPU: \`${Number.isFinite(cpu) ? `${(cpu * 100).toFixed(1)}%` : "n/a"}\``,
                  `-# Memory: \`${formatBytes(stats.memory?.used)}\`  •  Uptime: \`${formatUptime(stats.uptime)}\``
              ].join("\n");
          })
        : ["-# No Lavalink nodes are available."];

    const components = [
                        { type: 10, content: "## **Lavalink Nodes**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.node} Current audio node status.` }
                    ];
    body.forEach((content, index) => {
        components.push({ type: 10, content });
    });
    components.push({ type: 10, content: "-# Powered By <:endercloud_light:1470080678535368798> **[Endercloud ↗](https://endercloud.in/)**" });

    return { flags: 32768, components: [{ type: 17, components: [...components, { type: 10, content: "-# Hint: Use `/stats` for bot and player statistics." }] }] };
}

module.exports = {
    data: { name: "node", description: "Show Lavalink node status, players, latency and resource usage." },
    category: "general",
    buildPayload,

    async execute(client, interaction) {
        return interaction.createMessage(buildPayload(client));
    }
};
