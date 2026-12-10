"use strict";

function formatDuration(ms) {
    if (!ms || ms <= 0 || !Number.isFinite(ms)) return "LIVE";
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const pad = (n) => String(n).padStart(2, "0");
    return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${minutes}:${pad(seconds)}`;
}

function progressBar(current, total, size = 15) {
    if (!total || total <= 0) return "`LIVE`";
    const ratio = Math.min(Math.max(current / total, 0), 1);
    const filled = Math.round(size * ratio);
    return "▬".repeat(filled) + "●" + "▬".repeat(Math.max(size - filled, 0));
}

function parseDuration(input) {
    if (!input) return null;
    const regex = /(\d+)\s*(d|h|m|s)/gi;
    let match;
    let ms = 0;
    let found = false;
    const unitMs = { d: 86_400_000, h: 3_600_000, m: 60_000, s: 1_000 };
    while ((match = regex.exec(input)) !== null) {
        found = true;
        ms += Number(match[1]) * unitMs[match[2].toLowerCase()];
    }
    return found ? ms : null;
}

function humanizeMs(ms) {
    if (!ms) return "0s";
    const units = [
        ["d", 86_400_000],
        ["h", 3_600_000],
        ["m", 60_000],
        ["s", 1_000]
    ];
    const parts = [];
    let remaining = ms;
    for (const [label, unitMs] of units) {
        const val = Math.floor(remaining / unitMs);
        if (val > 0) {
            parts.push(`${val}${label}`);
            remaining -= val * unitMs;
        }
    }
    return parts.length ? parts.join(" ") : "0s";
}

function truncate(str, max = 100) {
    if (!str) return "";
    return str.length > max ? `${str.slice(0, max - 1)}…` : str;
}

module.exports = { formatDuration, progressBar, parseDuration, humanizeMs, truncate };
