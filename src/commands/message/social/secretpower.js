"use strict";

const slashCommand = require("../../interaction/social/secretpower");

module.exports = {
    name: "secretpower",
    aliases: ["power"],
    description: "Reveal a hidden power, mastery, and weakness.",
    category: "Social & Fun",
    permissions: { bot: [], user: [] },
    settings: { voice: false, player: false, current: false },
    devOnly: false,
    execute: slashCommand.executeMessage
};
