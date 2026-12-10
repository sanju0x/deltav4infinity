"use strict";

const emojis = require("../../settings/emoji");

const COLORS = {
    reset: "\x1b[0m",
    dim: "\x1b[2m",
    red: "\x1b[31m",
    green: "\x1b[32m",
    yellow: "\x1b[33m",
    blue: "\x1b[34m",
    magenta: "\x1b[35m",
    cyan: "\x1b[36m"
};

const WEBHOOK_URL = process.env.LOG_WEBHOOK_URL;
const ERROR_WEBHOOK_URL = process.env.ERROR_LOG_WEBHOOK_URL;
const SHARD_WEBHOOK_URL = process.env.SHARD_WEBHOOK_URL || WEBHOOK_URL;
const WEBHOOK_COLORS = {
    "[INFO]": 0x3498db,
    "[OK]": 0x2ecc71,
    "[WARN]": 0xf1c40f,
    "[ERROR]": 0xe74c3c,
    "[DEBUG]": 0x9b59b6,
    "[EVENT]": 0x1abc9c
};

function timestamp() {
    return new Date().toISOString().replace("T", " ").replace("Z", "");
}

function formatArgs(args) {
    return args.map((arg) => {
        if (arg instanceof Error) return arg.stack || arg.message;
        if (typeof arg === "string") return arg;
        try { return JSON.stringify(arg); } catch { return String(arg); }
    }).join(" ");
}

function sendWebhook(tag, args) {
    const webhookUrl = tag === "[ERROR]" ? (ERROR_WEBHOOK_URL || WEBHOOK_URL) : WEBHOOK_URL;
    if (!webhookUrl || typeof fetch !== "function") return;
    const description = formatArgs(args).slice(0, 4_000) || "No log message provided.";
    void fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            username: "Deltav4 Logger",
            embeds: [{
                title: tag.replace(/[\[\]]/g, ""),
                description: `\`\`\`\n${description}\n\`\`\``,
                color: WEBHOOK_COLORS[tag] || 0x5865f2,
                timestamp: new Date().toISOString()
            }]
        })
    }).catch(() => {});
}

function safeInline(value, fallback = "Unknown") {
    const text = String(value ?? fallback).replace(/`/g, "'").replace(/\s+/g, " ").trim();
    return (text || fallback).slice(0, 1_000);
}

function componentWebhookUrl(webhookUrl) {
    const url = new URL(webhookUrl);
    url.searchParams.set("with_components", "true");
    url.searchParams.set("wait", "true");
    return url.toString();
}

async function reportWebhookResponse(response, label) {
    if (response.ok) return;
    const body = await response.text().catch(() => "No response body");
    console.error(`[WEBHOOK] ${label} failed with HTTP ${response.status}: ${body.slice(0, 1_000)}`);
}

function sendShardWebhook(state, shardId, details = {}) {
    if (!SHARD_WEBHOOK_URL || typeof fetch !== "function") return;
    const states = {
        ready: { event: "READY", title: "Ready & Operational", emoji: emojis.success, color: 0x57f287 },
        reconnect: { event: "RESUMED", title: "Reconnected & Operational", emoji: emojis.success, color: 0x57f287 },
        disconnect: { event: "DISCONNECTED", title: "Disconnected", emoji: emojis.disconnect, color: 0xed4245 }
    };
    const status = states[state] || states.disconnect;
    const now = Math.floor(Date.now() / 1_000);
    const shard = safeInline(shardId, "0");
    const totalShards = Number.isFinite(details.totalShards) ? details.totalShards : 1;
    const metrics = [
        `- **Event Type:** \`${status.event}\``,
        `- **Shard ID:** \`#${shard}\` (Total: \`${totalShards}\`)`,
        `- **Timestamp:** <t:${now}:F> (<t:${now}:R>)`,
        Number.isFinite(details.guilds) ? `- **Guilds Cached:** \`${details.guilds}\`` : null,
        Number.isFinite(details.latency) ? `- **WebSocket Ping:** \`${Math.round(details.latency)}ms\`` : null,
        details.reason ? `- **Reason:** \`${safeInline(details.reason)}\`` : null
    ].filter(Boolean).join("\n");

    let webhookUrl;
    try {
        webhookUrl = componentWebhookUrl(SHARD_WEBHOOK_URL);
    } catch (error) {
        console.error("[WEBHOOK] Invalid SHARD_WEBHOOK_URL:", error.message);
        return;
    }

    void fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            username: "Deltav4 Shards",
            allowed_mentions: { parse: [] },
            flags: 32768,
            components: [{
                type: 17,
                accent_color: status.color,
                components: [
                    { type: 10, content: `${status.emoji} **Shard #${shard} — ${status.title}**` },
                    { type: 10, content: metrics },
                    { type: 10, content: `-# **Shard Connection Logger** • <t:${now}:f>` }
                ]
            }]
        })
    }).then((response) => reportWebhookResponse(response, `Shard #${safeInline(shardId, "0")} log`))
        .catch((error) => console.error("[WEBHOOK] Shard log request failed:", error.message));
}

function songPlayed(track, guild) {
    const webhookUrl = process.env.SONG_PLAY_WEBHOOK_URL;
    if (!webhookUrl || typeof fetch !== "function") return;
    const title = String(track?.info?.title || "Unknown track").replace(/[\[\]]/g, "\\$&").slice(0, 240);
    const url = track?.info?.uri || track?.info?.url || "https://discord.com";
    const requester = track?.requester?.globalName || track?.requester?.username || track?.requester?.tag || "Unknown";
    void fetch(webhookUrl, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "Deltav4 Music", embeds: [{ title: "Song started", color: 0xff70b7, description: `[${title}](${url})`, fields: [{ name: "Server", value: guild?.name || "Unknown server", inline: true }, { name: "Requested by", value: requester, inline: true }], timestamp: new Date().toISOString() }] })
    }).catch(() => {});
}

function base(color, tag, ...args) {
    const output = `${COLORS.dim}[${timestamp()}]${COLORS.reset} ${color}${tag.padEnd(7)}${COLORS.reset}`;
    const method = tag === "[ERROR]" ? console.error : console.log;
    method(output, ...args);
    sendWebhook(tag, args);
}

module.exports = {
    info: (...args) => base(COLORS.blue, "[INFO]", ...args),
    success: (...args) => base(COLORS.green, "[OK]", ...args),
    warn: (...args) => base(COLORS.yellow, "[WARN]", ...args),
    error: (...args) => base(COLORS.red, "[ERROR]", ...args),
    debug: (...args) => {
        if (process.env.DEBUG === "true") base(COLORS.magenta, "[DEBUG]", ...args);
    },
    event: (...args) => base(COLORS.cyan, "[EVENT]", ...args),
    shard: (state, shardId, details = {}) => {
        const messages = {
            ready: `Shard #${shardId} is ready.`,
            reconnect: `Shard #${shardId} reconnected and resumed its session.`,
            disconnect: `Shard #${shardId} disconnected.`
        };
        const tag = state === "disconnect" ? "[WARN]" : state === "ready" ? "[EVENT]" : "[OK]";
        const color = state === "disconnect" ? COLORS.yellow : state === "ready" ? COLORS.cyan : COLORS.green;
        const output = `${COLORS.dim}[${timestamp()}]${COLORS.reset} ${color}${tag.padEnd(7)}${COLORS.reset}`;
        const reason = details.reason ? ` ${details.reason}` : "";
        console.log(output, `${messages[state] || messages.disconnect}${reason}`);
        sendShardWebhook(state, shardId, details);
    },
    songPlayed
};
