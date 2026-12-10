"use strict";

const slashCommand = require("../../interaction/social/ship");

module.exports = {
    name: "ship",
    aliases: ["compatibility"],
    description: "Test two users' compatibility and duo dynamic.",
    category: "Social & Fun",
    permissions: { bot: [], user: [] },
    settings: { voice: false, player: false, current: false },
    devOnly: false,
    execute: slashCommand.executeMessage
};
