"use strict";

const path = require("node:path");
const { createCanvas, loadImage, GlobalFonts } = require("@napi-rs/canvas");
const logger = require("../../../functions/core/logger");
const { formatDuration, progressBar } = require("../../../functions/core/format");
const { setPlayingVoiceStatus } = require("../../../functions/music/voiceChannelStatus");

const ASSETS_DIR = path.join(__dirname, "../../../../assets");
const FONT_FAMILY = "Segoe UI";
try {
    GlobalFonts.registerFromPath(path.join(ASSETS_DIR, "fonts", "SegoeUI.ttf"), FONT_FAMILY);
} catch {}

const WIDTH = 1450;
const HEIGHT = 700;
const OUTPUT_SCALE = 0.6;
const NOW_PLAYING_UPDATE_INTERVAL = 10_000;
const nowPlayingUpdateTimers = new Map();
const BASE_THEME = {
    background: "#10121b", backgroundEdge: "#090a10", cardBorder: "rgba(150, 160, 255, 0.22)",
    panel: "#151827", panelBorder: "rgba(150, 160, 255, 0.22)", accent: "#8c88ee",
    accentDark: "#b5b3ff", accentDeep: "#25284e", titleText: "#080913", subtitleText: "#42467c",
    mutedText: "#b7bfd8", brightText: "#f2f4ff"
};

function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

function formatTime(milliseconds) {
    if (!milliseconds || milliseconds < 0) return "00:00";
    const totalSeconds = Math.floor(milliseconds / 1000);
    return `${String(Math.floor(totalSeconds / 60)).padStart(2, "0")}:${String(totalSeconds % 60).padStart(2, "0")}`;
}

function fitText(context, text, maxWidth) {
    let value = String(text || "Unknown");
    if (context.measureText(value).width <= maxWidth) return value;
    while (value.length > 4 && context.measureText(`${value}...`).width > maxWidth) value = value.slice(0, -1);
    return `${value}...`;
}

function hsl(hue, saturation, lightness) {
    const amount = saturation * Math.min(lightness, 1 - lightness);
    const channel = (offset) => {
        const key = (offset + hue / 30) % 12;
        return lightness - amount * Math.max(-1, Math.min(key - 3, Math.min(9 - key, 1)));
    };
    return `#${[channel(0), channel(8), channel(4)].map(value => Math.round(value * 255).toString(16).padStart(2, "0")).join("")}`;
}

function artworkTheme(artwork) {
    if (!artwork) return BASE_THEME;
    try {
        const sample = createCanvas(32, 32);
        const context = sample.getContext("2d");
        context.drawImage(artwork, 0, 0, 32, 32);
        const pixels = context.getImageData(0, 0, 32, 32).data;
        let red = 0;
        let green = 0;
        let blue = 0;
        let saturation = 0;
        let count = 0;
        for (let index = 0; index < pixels.length; index += 16) {
            const r = pixels[index] / 255;
            const g = pixels[index + 1] / 255;
            const b = pixels[index + 2] / 255;
            const maximum = Math.max(r, g, b);
            const minimum = Math.min(r, g, b);
            const difference = maximum - minimum;
            red += r;
            green += g;
            blue += b;
            saturation += difference / Math.max(maximum, 0.01);
            count++;
        }

        red /= count;
        green /= count;
        blue /= count;
        const maximum = Math.max(red, green, blue);
        const minimum = Math.min(red, green, blue);
        const lightness = (maximum + minimum) / 2;
        const chroma = maximum - minimum;
        let hue = 250;
        if (chroma > 0.02) {
            hue = maximum === red
                ? ((green - blue) / chroma) % 6
                : maximum === green
                    ? (blue - red) / chroma + 2
                    : (red - green) / chroma + 4;
            hue = (hue * 60 + 360) % 360;
        }

        const sat = clamp(saturation / count + 0.2, 0.42, 0.82);
        return {
            background: hsl(hue, 0.28, 0.08), backgroundEdge: hsl(hue, 0.24, 0.045),
            cardBorder: `hsla(${hue}, 75%, 72%, 0.25)`, panel: hsl(hue, 0.28, 0.115),
            panelBorder: `hsla(${hue}, 65%, 70%, 0.24)`, accent: hsl(hue, sat, 0.68),
            accentDark: hsl(hue, sat, 0.82), accentDeep: hsl(hue, sat, 0.19),
            titleText: lightness > 0.62 ? "#090a12" : "#f5f6ff",
            subtitleText: lightness > 0.62 ? hsl(hue, sat, 0.35) : hsl(hue, 0.3, 0.82),
            mutedText: "#b7bfd8", brightText: "#f2f4ff"
        };
    } catch {
        return BASE_THEME;
    }
}

async function loadArtwork(artworkUrl) {
    if (!artworkUrl) return null;
    try {
        const response = await fetch(artworkUrl);
        if (!response.ok) return null;
        return await loadImage(Buffer.from(await response.arrayBuffer()));
    } catch {
        return null;
    }
}

function sourceMeta(track) {
    const raw = `${track?.info?.sourceName || ""} ${track?.info?.uri || ""}`.toLowerCase();
    const sources = [
        ["spotify", "Spotify", "spotify.png"], ["soundcloud", "SoundCloud", "soundcloud.png"],
        ["apple", "Apple Music", "applemusic.png"], ["deezer", "Deezer", "deezer.png"],
        ["jiosaavn", "JioSaavn", "jiosaavn.png"], ["youtube", "YouTube", "youtube.png"]
    ];
    const match = sources.find(([key]) => raw.includes(key));
    return match ? { name: match[1], file: match[2] } : { name: "Music", file: "default.png" };
}

function drawPlaceholderArt(context, x, y, width, height, theme) {
    context.fillStyle = theme.accentDeep;
    context.fillRect(x, y, width, height);
    context.fillStyle = theme.accentDark;
    context.font = `bold 90px "${FONT_FAMILY}"`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("♫", x + width / 2, y + height / 2);
}

async function renderNowPlayingCard(track, player) {
    const canvas = createCanvas(WIDTH, HEIGHT);
    const context = canvas.getContext("2d");
    const artwork = await loadArtwork(track?.info?.artworkUrl);
    const theme = artworkTheme(artwork);
    const source = sourceMeta(track);
    let sourceIcon = null;
    try {
        sourceIcon = await loadImage(path.join(ASSETS_DIR, "sources", source.file));
    } catch {}
    let badgeIcon = null;
    try {
        badgeIcon = await loadImage(path.join(ASSETS_DIR, "icon.svg"));
    } catch {}

    const title = track?.info?.title || "Unknown";
    const author = track?.info?.author || "Unknown";
    const duration = Math.max(Number(track?.info?.duration) || 0, 0);
    const position = Math.max(Number(player?.position) || 0, 0);
    const progress = duration > 0 ? clamp(position / duration, 0, 1) : 0;
    const currentTime = duration ? formatTime(position) : "LIVE";
    const totalTime = duration ? formatTime(duration) : "LIVE";
    const requesterName = track?.requester?.username || track?.requester?.tag || "Unknown";
    const queueSize = player?.queue?.tracks?.length ?? 0;
    const volume = clamp(Number(player?.volume ?? 100), 0, 150);
    const repeat = String(player?.repeatMode || "off").toLowerCase();
    const loopMode = repeat === "off" ? "Off" : repeat[0].toUpperCase() + repeat.slice(1);

    const backdrop = context.createLinearGradient(0, 0, WIDTH, HEIGHT);
    backdrop.addColorStop(0, theme.background);
    backdrop.addColorStop(1, theme.backgroundEdge);
    context.fillStyle = backdrop;
    context.fillRect(0, 0, WIDTH, HEIGHT);
    context.fillStyle = theme.background;
    context.beginPath();
    context.roundRect(0, 0, WIDTH, HEIGHT, 42);
    context.fill();
    context.strokeStyle = theme.cardBorder;
    context.lineWidth = 2;
    context.stroke();

    const padding = 30;
    const topY = 30;
    const topHeight = 400;
    const artX = padding;
    const artWidth = 400;
    const infoX = artX + artWidth + 24;
    const infoWidth = WIDTH - infoX - padding;
    context.save();
    context.beginPath();
    context.roundRect(artX, topY, artWidth, topHeight, 32);
    context.clip();
    if (artwork) {
        const scale = Math.max(artWidth / artwork.width, topHeight / artwork.height);
        const drawWidth = artwork.width * scale;
        const drawHeight = artwork.height * scale;
        context.drawImage(artwork, artX + (artWidth - drawWidth) / 2, topY + (topHeight - drawHeight) / 2, drawWidth, drawHeight);
    } else {
        drawPlaceholderArt(context, artX, topY, artWidth, topHeight, theme);
    }
    context.restore();

    context.fillStyle = theme.accent;
    context.beginPath();
    context.roundRect(infoX, topY, infoWidth, topHeight, 32);
    context.fill();
    const contentX = infoX + 42;
    const contentWidth = infoWidth - 84;
    context.textAlign = "left";
    context.textBaseline = "middle";
    context.fillStyle = theme.titleText;
    context.font = `bold 60px "${FONT_FAMILY}"`;
    context.fillText(fitText(context, title, contentWidth), contentX, topY + 72);
    context.fillStyle = theme.subtitleText;
    context.font = `600 30px "${FONT_FAMILY}"`;
    context.fillText(fitText(context, author, contentWidth), contentX, topY + 130);

    const barY = topY + 211;
    const barHeight = 26;
    context.fillStyle = "rgba(16, 17, 31, 0.22)";
    context.beginPath();
    context.roundRect(contentX, barY, contentWidth, barHeight, 13);
    context.fill();
    if (progress > 0) {
        context.fillStyle = theme.accentDeep;
        context.beginPath();
        context.roundRect(contentX, barY, Math.max(barHeight, contentWidth * progress), barHeight, 13);
        context.fill();
    }

    const timeY = topY + 335;
    context.fillStyle = theme.titleText;
    context.font = `bold 58px "${FONT_FAMILY}"`;
    context.fillText(currentTime, contentX, timeY);
    const currentWidth = context.measureText(currentTime).width;
    context.fillStyle = theme.subtitleText;
    context.font = `600 28px "${FONT_FAMILY}"`;
    context.fillText(totalTime, contentX + currentWidth + 18, timeY);

    const badgeX = infoX + infoWidth - 74;
    const badgeY = topY + topHeight - 73;
    context.fillStyle = theme.accentDark;
    context.beginPath();
    context.arc(badgeX, badgeY, 43, 0, Math.PI * 2);
    context.fill();
    if (badgeIcon) context.drawImage(badgeIcon, badgeX - 26, badgeY - 26, 52, 52);

    const metaX = padding;
    const metaY = 454;
    const metaWidth = WIDTH - padding * 2;
    const metaHeight = 84;
    context.fillStyle = theme.panel;
    context.beginPath();
    context.roundRect(metaX, metaY, metaWidth, metaHeight, 22);
    context.fill();
    context.strokeStyle = theme.panelBorder;
    context.stroke();
    context.fillStyle = theme.accent;
    context.beginPath();
    context.roundRect(metaX, metaY + 22, 6, 40, 3);
    context.fill();
    context.textAlign = "left";
    context.fillStyle = theme.mutedText;
    context.font = `500 26px "${FONT_FAMILY}"`;
    context.fillText("Added by", metaX + 34, metaY + metaHeight / 2);
    const addedByWidth = context.measureText("Added by").width;
    context.fillStyle = theme.accentDark;
    context.font = `700 28px "${FONT_FAMILY}"`;
    context.fillText(fitText(context, requesterName, 300), metaX + 34 + addedByWidth + 14, metaY + metaHeight / 2);

    const statsY = 558;
    const statsHeight = 100;
    context.fillStyle = theme.panel;
    context.beginPath();
    context.roundRect(metaX, statsY, metaWidth, statsHeight, 22);
    context.fill();
    context.strokeStyle = theme.panelBorder;
    context.stroke();
    const stats = [
        { label: source.name, value: null, icon: sourceIcon },
        { label: "Queue Size:", value: String(queueSize) },
        { label: "Volume:", value: `${volume}%` },
        { label: "Loop:", value: loopMode }
    ];
    const segmentWidth = metaWidth / stats.length;
    stats.forEach((stat, index) => {
        const centerX = metaX + segmentWidth * index + segmentWidth / 2;
        const centerY = statsY + statsHeight / 2;
        if (index > 0) {
            context.fillStyle = theme.panelBorder;
            context.fillRect(metaX + segmentWidth * index, statsY + 25, 2, statsHeight - 50);
        }
        if (stat.icon) {
            context.drawImage(stat.icon, centerX - 94, centerY - 20, 40, 40);
            context.textAlign = "left";
            context.fillStyle = theme.brightText;
            context.font = `700 28px "${FONT_FAMILY}"`;
            context.fillText(stat.label, centerX - 42, centerY);
            return;
        }
        context.textAlign = "center";
        context.fillStyle = theme.mutedText;
        context.font = `600 26px "${FONT_FAMILY}"`;
        const labelWidth = context.measureText(stat.label).width;
        context.fillText(stat.label, centerX - 12 - labelWidth / 2, centerY);
        context.fillStyle = theme.accentDark;
        context.font = `700 28px "${FONT_FAMILY}"`;
        context.fillText(stat.value, centerX + 12 + labelWidth / 2, centerY);
    });

    const output = createCanvas(Math.round(WIDTH * OUTPUT_SCALE), Math.round(HEIGHT * OUTPUT_SCALE));
    const outputContext = output.getContext("2d");
    outputContext.imageSmoothingEnabled = true;
    outputContext.imageSmoothingQuality = "high";
    outputContext.drawImage(canvas, 0, 0, output.width, output.height);
    return output.encode("png");
}

async function buildNowPlayingPayload(player, track) {
    let image;
    try {
        image = await renderNowPlayingCard(track, player);
    } catch (error) {
        logger.debug(`Could not render now-playing card: ${error.message}`);
    }
    const imageName = image ? `nowplaying-${Date.now()}.png` : null;

    const components = [
        ...(image ? [{ type: 12, items: [{ media: { url: `attachment://${imageName}` } }] }] : [{
            type: 10,
            content: track.info.isStream
                ? "Live stream"
                : `${progressBar(player.position, track.info.duration)}\n\`${formatDuration(player.position)} / ${formatDuration(track.info.duration)}\``
        }]),
        {
            type: 1,
            components: [
                { type: 2, style: player.paused ? 3 : 1, label: player.paused ? "Resume" : "Pause", custom_id: "music:pauseresume" },
                { type: 2, style: 2, label: "Skip", custom_id: "music:skip" },
                { type: 2, style: 4, label: "Stop", custom_id: "music:stop" },
                { type: 2, style: 3, label: "Dashboard", custom_id: "music:dashboard" }
            ]
        }
    ];

    return {
        content: { flags: 32768, components: [{ type: 17, components }] },
        file: image ? { file: image, name: imageName } : null
    };
}

async function editNowPlayingPanel(channel, messageId, payload) {
    const content = { ...payload.content };

    // A channel message edit accepts uploads through content.file, not as the
    // third argument used by createMessage. Explicitly describe attachment 0
    // so Discord replaces the previous render instead of retaining it.
    delete content.flags;
    content.attachments = payload.file
        ? [{ id: 0, filename: payload.file.name }]
        : [];
    if (payload.file) content.file = payload.file;

    return channel.editMessage(messageId, content);
}

function stopNowPlayingUpdates(player) {
    const entry = nowPlayingUpdateTimers.get(player.guildId);
    if (!entry || entry.player !== player) return;
    clearInterval(entry.timer);
    nowPlayingUpdateTimers.delete(player.guildId);
}

function startNowPlayingUpdates(client, player) {
    const existing = nowPlayingUpdateTimers.get(player.guildId);
    if (existing) clearInterval(existing.timer);
    nowPlayingUpdateTimers.delete(player.guildId);

    let updating = false;
    const entry = { player, timer: null };
    entry.timer = setInterval(async () => {
        if (updating || nowPlayingUpdateTimers.get(player.guildId) !== entry) return;

        const messageId = player.get("nowPlayingMessageId");
        const track = player.queue?.current;
        const channel = client.getChannel(player.textChannelId);
        if (!messageId || !track || !channel) {
            stopNowPlayingUpdates(player);
            return;
        }

        updating = true;
        try {
            const payload = await buildNowPlayingPayload(player, track);
            if (nowPlayingUpdateTimers.get(player.guildId) !== entry || player.queue?.current !== track) return;
            await editNowPlayingPanel(channel, messageId, payload);
        } catch (error) {
            logger.debug(`Could not refresh now-playing panel ${messageId}: ${error.message}`);
        } finally {
            updating = false;
        }
    }, NOW_PLAYING_UPDATE_INTERVAL);
    entry.timer.unref();
    nowPlayingUpdateTimers.set(player.guildId, entry);
}

module.exports = {
    name: "trackStart",
    renderNowPlayingCard,
    buildNowPlayingPayload,
    editNowPlayingPanel,
    startNowPlayingUpdates,
    stopNowPlayingUpdates,

    async execute(client, player, track) {
        track = track || player.queue?.current;
        const repair = player.get("repairTrackStart");
        if (repair) {
            player.set("repairTrackStart", null);
            if (repair.track === track) {
                player.paused = repair.paused;
                player.playing = !repair.paused;
                return;
            }
        }

        player.set("lastPlayedTrack", track);
        require("../../../database/helpers/botActivity").played(track);
        logger.songPlayed(track, client.guilds.get(player.guildId));
        await setPlayingVoiceStatus(client, player, track);
        const channel = client.getChannel(player.textChannelId);
        if (!channel) return;

        stopNowPlayingUpdates(player);
        const payload = await buildNowPlayingPayload(player, track);
        const existingMessageId = player.get("nowPlayingMessageId");
        let message = null;

        if (existingMessageId) {
            message = await editNowPlayingPanel(channel, existingMessageId, payload).catch(error => {
                logger.debug(`Could not update now-playing panel ${existingMessageId} on track start: ${error.message}`);
                return null;
            });
        }

        if (!message) {
            message = await channel.createMessage(payload.content, payload.file ? [payload.file] : undefined).catch(() => null);
        }
        if (message) {
            player.set("nowPlayingMessageId", message.id || existingMessageId);
            startNowPlayingUpdates(client, player);
        }
    }
};
