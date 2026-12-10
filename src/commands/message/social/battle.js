"use strict";

const slashCommand = require("../../interaction/social/battle");

module.exports = {
    name: "battle",
    aliases: ["fight"],
    description: "Battle another user with power, luck, and strategy.",
    category: "Social & Fun",
    permissions: { bot: [], user: [] },
    settings: { voice: false, player: false, current: false },
    devOnly: false,
    execute: slashCommand.executeMessage
};
