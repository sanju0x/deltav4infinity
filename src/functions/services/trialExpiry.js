"use strict";
const { randomUUID } = require("node:crypto");
const { trialDb } = require("../../database/helpers/noPrefixTrials");
const { hasNoPrefixUser } = require("../../database/helpers/noPrefixUsers");
const logger = require("../core/logger");
const { configured } = require("../../database/mongoDocumentDb");

async function notifyTrialStarts(client) {
    const claims = (await trialDb()).collection("claims");
    for (let count = 0; count < 100; count++) {
        const now = Date.now(), lease = randomUUID();
        const row = await claims.findOneAndUpdate({
            claimed: true, disabled: { $ne: true }, endsAt: { $gt: now },
            startNotificationPending: true,
            $or: [{ startNotifyAfter: null }, { startNotifyAfter: { $lte: now } }]
        }, { $set: { startNotifyLease: lease, startNotifyAfter: now + 300_000 } }, { returnDocument: "after" });
        if (!row) break;
        try {
            const dm = await client.getDMChannel(row._id);
            await dm.createMessage({
                flags: 32768,
                allowedMentions: { everyone: false, users: false, roles: false },
                components: [{ type: 17, accent_color: 0x57F287, components: [
                    { type: 10, content: "## Your Delta trial has started!" },
                    { type: 14, divider: true, spacing: 1 },
                    { type: 10, content: `Your **30-day no-prefix trial** is now active. Use Delta commands without the server prefix.\n\n**Ends:** <t:${Math.floor(row.endsAt / 1000)}:F> (<t:${Math.floor(row.endsAt / 1000)}:R>)` },
                    { type: 10, content: "-# Enjoy your trial! You can check its status on the Delta website." }
                ] }]
            });
            await claims.updateOne({ _id: row._id, startNotifyLease: lease }, {
                $set: { startNotificationPending: false, startNotifiedAt: Date.now() },
                $unset: { startNotifyLease: "", startNotifyError: "" }
            });
        } catch (error) {
            const closed = [50007, 50013].includes(error.code);
            await claims.updateOne({ _id: row._id, startNotifyLease: lease }, {
                $set: { startNotifyError: String(error.message).slice(0, 300), ...(closed
                    ? { startNotificationPending: false, startNotifiedAt: Date.now() }
                    : { startNotifyAfter: Date.now() + 300_000 }) },
                $unset: { startNotifyLease: "" }
            });
        }
    }
}

async function expireTrials(client) {
    const claims = (await trialDb()).collection("claims");
    // Leases coordinate notification delivery across bot clusters.
    for (let count = 0; count < 100; count++) {
        const now = Date.now(), lease = randomUUID();
        const row = await claims.findOneAndUpdate({
            claimed: true, notifiedAt: null,
            $and: [
                { $or: [{ endsAt: { $lte: now } }, { disabled: true }] },
                { $or: [{ notifyAfter: null }, { notifyAfter: { $lte: now } }] }
            ]
        }, { $set: { notifyLease: lease, notifyAfter: now + 300_000 } }, { returnDocument: "after" });
        if (!row) break;
        try {
            const dm = await client.getDMChannel(row._id);
            const permanent = hasNoPrefixUser(row._id);
            await dm.createMessage({ content: `Your Delta no-prefix trial has ${row.disabled ? "been disabled" : "ended"}. ${permanent ? "Your permanent no-prefix access remains active." : "Your trial no-prefix access has been removed. You can still use commands with the server prefix."}`, allowedMentions: { everyone: false, users: false, roles: false } });
            await claims.updateOne({ _id: row._id, notifyLease: lease }, { $set: { notifiedAt: Date.now() }, $unset: { notifyLease: "", notifyError: "" } });
        } catch (error) {
            const closed = [50007, 50013].includes(error.code);
            await claims.updateOne({ _id: row._id, notifyLease: lease }, { $set: { notifyError: String(error.message).slice(0, 300), ...(closed ? { notifiedAt: Date.now() } : { notifyAfter: Date.now() + 300_000 }) }, $unset: { notifyLease: "" } });
        }
    }
}
function startTrialExpiry(client) {
    if (!configured()) { logger.warn("Trials disabled: MongoDB configuration is missing."); return; }
    let running = false;
    const tick = async () => {
        if (running || !client.ready) return;
        running = true;
        try { await notifyTrialStarts(client); await expireTrials(client); } catch (error) { logger.error("Trial notifications failed:", error.message); }
        finally { running = false; }
    };
    client.once("ready", tick);
    const timer = setInterval(tick, 60_000);
    timer.unref();
    return timer;
}
module.exports = { expireTrials, notifyTrialStarts, startTrialExpiry };
