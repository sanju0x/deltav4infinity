"use strict";

const { canModerate, botCanModerate } = require("../core/permissions");
const { parseDuration } = require("../core/format");

function hierarchyFailure(guild, actor, bot, target) {
    if (!target) return "Mention a member or provide their ID.";
    const actorCheck = canModerate(guild, actor, target);
    if (!actorCheck.ok) return actorCheck.reason;
    const botCheck = botCanModerate(guild, bot, target);
    return botCheck.ok ? null : botCheck.reason;
}

async function banMember({ guild, actor, bot, target, reason }) {
    const failure = hierarchyFailure(guild, actor, bot, target);
    if (failure) return { ok: false, reason: failure };
    await guild.banMember(target.id, 0, reason);
    return { ok: true };
}

async function timeoutMember({ guild, actor, bot, target, duration, reason, maxDurationMs }) {
    const failure = hierarchyFailure(guild, actor, bot, target);
    if (failure) return { ok: false, reason: failure };

    if (String(duration).toLowerCase() === "clear") {
        await target.edit({ communicationDisabledUntil: null }, reason);
        return { ok: true, cleared: true, durationMs: null };
    }

    const durationMs = parseDuration(duration);
    if (!durationMs || durationMs <= 0) return { ok: false, reason: "Use a duration such as 10m, 1h, or 3d." };
    if (durationMs > maxDurationMs) return { ok: false, reason: "Discord caps timeouts at 28 days." };

    const communicationDisabledUntil = new Date(Date.now() + durationMs).toISOString();
    await target.edit({ communicationDisabledUntil }, reason);
    return { ok: true, cleared: false, durationMs };
}

module.exports = { banMember, timeoutMember };
