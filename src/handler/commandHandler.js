"use strict";

const fs = require("node:fs");
const path = require("node:path");
const logger = require("../functions/core/logger");

function walk(dir) {
    let results = [];
    if (!fs.existsSync(dir)) return results;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            results = results.concat(walk(fullPath));
        } else if (entry.isFile() && entry.name.endsWith(".js")) {
            results.push(fullPath);
        }
    }
    return results;
}

function loadCommands(client) {
    client.interactionCommands = new Map();
    client.messageCommands = new Map();

    const interactionDir = path.join(__dirname, "..", "commands", "interaction");
    const messageDir = path.join(__dirname, "..", "commands", "message");

    let loaded = 0;
    for (const file of walk(interactionDir)) {
        delete require.cache[require.resolve(file)];
        const command = require(file);
        if (command?.name && !command.data) {
            command.data = {
                name: command.name,
                description: command.description || "No description.",
                ...(command.options ? { options: command.options } : {})
            };
        }
        if (!command?.data?.name || typeof command.execute !== "function") {
            logger.warn(`Skipped invalid interaction command file: ${file}`);
            continue;
        }

        if (!command.category) {
            const relative = path.relative(interactionDir, file);
            command.category = relative.split(path.sep)[0];
        }
        client.interactionCommands.set(command.data.name, command);
        loaded++;
    }
    const interactionCount = loaded;

    loaded = 0;
    for (const file of walk(messageDir)) {
        delete require.cache[require.resolve(file)];
        const command = require(file);
        if (!command?.name || typeof command.execute !== "function") {
            logger.warn(`Skipped invalid message command file: ${file}`);
            continue;
        }
        client.messageCommands.set(command.name, command);
        for (const alias of command.aliases || []) {
            client.messageCommands.set(alias, command);
        }
        loaded++;
    }
    logger.success(`Commands ready: ${interactionCount} slash command(s), ${loaded} prefix command(s).`);
    return { interaction: interactionCount, message: loaded };
}

function buildApplicationCommandPayload(client) {
    return [...client.interactionCommands.values()].map((cmd) => cmd.data);
}

module.exports = { walk, loadCommands, buildApplicationCommandPayload };
