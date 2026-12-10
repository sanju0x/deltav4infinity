"use strict";

const slashCommand = require("../../interaction/social/futurejob");

module.exports = {
    name: "futurejob",
    aliases: ["career"],
    description: "Discover a user's hilariously accurate future career.",
    category: "Social & Fun",
    permissions: { bot: [], user: [] },
    settings: { voice: false, player: false, current: false },
    devOnly: false,
    execute: slashCommand.executeMessage
};
