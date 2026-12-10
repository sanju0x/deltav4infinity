"use strict";
const { configured, getDb } = require("../mongoDocumentDb");
const logger = require("../../functions/core/logger");
async function trialDb(name = process.env.TRIAL_MONGODB_DATABASE || "delta_trials") {
    if (!configured()) throw new Error("MongoDB is required for trials");
    return getDb(name);
}
async function isActive(userId) {
    if (!configured()) return false;
    try {
        const db = await trialDb();
        return !!await db.collection("claims").findOne({ _id: userId, claimed: true, disabled: { $ne: true }, endsAt: { $gt: Date.now() } }, { projection: { _id: 1 } });
    } catch (error) {
        logger.error("Trial access lookup failed:", error.message);
        return false;
    }
}
module.exports = { trialDb, isActive };
