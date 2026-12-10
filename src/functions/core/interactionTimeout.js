"use strict";
const responseEmojis = require("../../settings/emoji");


const TIMEOUT_MS = 2 * 60 * 1000;
const FOOTER = "-# Powered By <:endercloud_light:1470080678535368798> **[Endercloud \u2197](https://endercloud.in/)**";

function timedOutPayload(commandName, prefix = "/") {
    return {
        flags: 32768,
        components: [
            {
                type: 17,
                components: [
                        { type: 10, content: "## **Interaction timed out**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.info} This panel is no longer active.` },
                        { type: 10, content: FOOTER },
                        { type: 10, content: `-# Hint: Run \`${prefix}${commandName}\` to open a fresh panel.` }
                    ]
            }
        ]
    };
}

function scheduleInteractionTimeout(interaction, commandName) {
    const timer = setTimeout(() => {
        interaction.editOriginalMessage(timedOutPayload(commandName)).catch(() => {});
    }, TIMEOUT_MS);
    timer.unref?.();
}

function scheduleMessageTimeout(message, commandName, prefix) {
    const timer = setTimeout(() => {
        message.edit(timedOutPayload(commandName, prefix)).catch(() => {});
    }, TIMEOUT_MS);
    timer.unref?.();
}

module.exports = { scheduleInteractionTimeout, scheduleMessageTimeout, timedOutPayload };
