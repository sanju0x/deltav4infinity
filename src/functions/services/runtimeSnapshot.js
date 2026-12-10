"use strict";

function metric(value) {
    return Number.isFinite(value) && value >= 0 ? value : null;
}

function runtimeSnapshot(client) {
    const servers = new Map();
    for (const guild of client.guilds.values()) {
        const id = guild.shard?.id;
        servers.set(id, (servers.get(id) || 0) + 1);
    }
    const shards = Array.from(client.shards.values(), shard => ({
        id: shard.id,
        status: shard.status,
        servers: servers.get(shard.id) || 0,
        latency: shard.ready ? metric(shard.latency) : null
    })).sort((a, b) => a.id - b.id);
    const nodes = Array.from(client.lavalink?.nodeManager?.nodes.values() || [], node => {
        const stats = node.connected && node.stats?.uptime > 0 ? node.stats : {};
        return {
            id: node.id, connected: !!node.connected,
            players: metric(stats.players), playing: metric(stats.playingPlayers),
            cpu: metric(stats.cpu?.lavalinkLoad), memory: metric(stats.memory?.used),
            uptime: metric(stats.uptime), deficits: metric(stats.frameStats?.deficit)
        };
    });
    return { cluster: 0, shards, nodes, seenAt: new Date() };
}

module.exports = { runtimeSnapshot };
