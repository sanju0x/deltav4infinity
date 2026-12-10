"use strict";

const db = require("../db");

const insertRun = db.prepare(`
    INSERT INTO maintenance_runs (
        requested_by, slash_command_count, prefix_command_count, event_count, created_at
    ) VALUES (?, ?, ?, ?, ?)
`);

function recordMaintenanceRun(requestedBy, commands, eventCount) {
    insertRun.run(requestedBy, commands.interaction, commands.message, eventCount, Date.now());
}

module.exports = { recordMaintenanceRun };
