"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");
const logger = require("../core/logger");

const ROOT = path.join(__dirname, "..", "..", "..");
const DATA_DIR = path.join(ROOT, "data");
const BACKUP_DIR = path.join(ROOT, "backups");
const INTERVAL_MS = 10 * 60 * 1000;

function recipients() {
    return [...new Set(String(process.env.BACKUP_RECIPIENT_IDS || "").split(/[\s,]+/).filter((id) => /^\d{17,20}$/.test(id)))];
}

function createArchive(file) {
    return new Promise((resolve, reject) => {
        const child = spawn("tar", ["-a", "-c", "-f", file, "-C", ROOT, "data"], { windowsHide: true });
        let error = "";
        child.stderr.on("data", (chunk) => { error += chunk; });
        child.on("error", reject);
        child.on("close", (code) => code === 0 ? resolve() : reject(new Error(error || `tar exited with code ${code}`)));
    });
}

async function sendBackup(client) {
    const userIds = recipients();
    if (!userIds.length || !fs.existsSync(DATA_DIR)) return;
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const archive = path.join(BACKUP_DIR, `data-backup-${stamp}.zip`);
    try {
        await createArchive(archive);
        const file = fs.readFileSync(archive);
        const deliveries = await Promise.allSettled(userIds.map(async (userId) => {
            const dm = await client.getDMChannel(userId);
            await dm.createMessage({ content: "Database backup" }, [{ file, name: path.basename(archive) }]);
        }));
        const delivered = deliveries.filter((result) => result.status === "fulfilled").length;
        if (!delivered) throw new Error("Backup could not be delivered to any configured recipient.");
        logger.success(`Database backup sent to ${delivered}/${userIds.length} recipient(s).`);
    } catch (error) {
        logger.error("Database backup failed:", error);
    } finally {
        fs.unlink(archive, () => {});
    }
}

function startDatabaseBackups(client) {
    setInterval(() => void sendBackup(client), INTERVAL_MS).unref();
    logger.info("Database backup scheduler enabled (runs every 10 minutes when recipients are configured).");
}

module.exports = { startDatabaseBackups, sendBackup };
