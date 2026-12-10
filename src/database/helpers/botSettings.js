"use strict";

const db = require("../db");

const getSetting = db.prepare("SELECT setting_value FROM bot_settings WHERE setting_key = ?");
const upsertSetting = db.prepare(`
    INSERT INTO bot_settings (setting_key, setting_value, updated_at) VALUES (?, ?, ?)
    ON CONFLICT(setting_key) DO UPDATE SET setting_value = excluded.setting_value, updated_at = excluded.updated_at
`);

function isMaintenanceEnabled() {
    return getSetting.get("maintenance_mode")?.setting_value === "1";
}

function setMaintenanceEnabled(enabled) {
    upsertSetting.run("maintenance_mode", enabled ? "1" : "0", Date.now());
}

module.exports = { isMaintenanceEnabled, setMaintenanceEnabled };
