"use strict";

const slashCommand = require("../../interaction/social/future");

module.exports = {
    name: "future",
    aliases: ["prediction"],
    description: "Peek at a user's next big plot twist.",
    category: "Social & Fun",
    permissions: { bot: [], user: [] },
    settings: { voice: false, player: false, current: false },
    devOnly: false,
    execute: slashCommand.executeMessage
};
