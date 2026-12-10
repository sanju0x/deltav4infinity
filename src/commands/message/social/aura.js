"use strict";

const slashCommand = require("../../interaction/social/aura");

module.exports = {
    name: "aura",
    aliases: ["auracheck"],
    description: "Scan a user's aura and reveal their energy tier.",
    category: "Social & Fun",
    permissions: { bot: [], user: [] },
    settings: { voice: false, player: false, current: false },
    devOnly: false,
    execute: slashCommand.executeMessage
};
