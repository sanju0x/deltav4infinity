"use strict";

const path = require("node:path");
const logger = require("../functions/core/logger");
const { walk } = require("./commandHandler");

function resolveEmitter(client, relativeDir) {
    const [scope, group] = relativeDir.split(path.sep);
    if (scope === "bot") return client;
    if (scope === "lavalink" && group === "node") return client.lavalink.nodeManager;
    if (scope === "lavalink" && (group === "player" || group === "track")) return client.lavalink;
    return null;
}

function loadEvents(client) {
    for (const { emitter, name, listener } of client.eventListeners || []) {
        emitter.removeListener(name, listener);
    }
    client.eventListeners = [];

    const eventsDir = path.join(__dirname, "..", "events");
    let loaded = 0;

    for (const file of walk(eventsDir)) {
        delete require.cache[require.resolve(file)];
        const event = require(file);

        if (!event?.name || typeof event.execute !== "function") {
            logger.warn(`Skipped invalid event file: ${file}`);
            continue;
        }

        const emitter = resolveEmitter(client, path.relative(eventsDir, path.dirname(file)));
        if (!emitter) {
            logger.warn(`No emitter found for event file: ${file}`);
            continue;
        }

        const listener = async (...args) => {
            try {
                await event.execute(client, ...args);
            } catch (err) {
                logger.error(`Error in event "${event.name}":`, err);
            }
        };

        if (event.once) emitter.once(event.name, listener);
        else emitter.on(event.name, listener);
        client.eventListeners.push({ emitter, name: event.name, listener });
        loaded++;
    }

    logger.success(`Events ready: ${loaded} listener(s).`);
    return loaded;
}

module.exports = { loadEvents };
