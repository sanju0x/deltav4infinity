"use strict";

const slashCommand = require("../../interaction/social/fortune");

module.exports = {
    name: "fortune",
    aliases: ["luck"],
    description: "Reveal a fortune, lucky number, day, and rarity.",
    category: "Social & Fun",
    permissions: { bot: [], user: [] },
    settings: { voice: false, player: false, current: false },
    devOnly: false,
    execute: slashCommand.executeMessage
};
