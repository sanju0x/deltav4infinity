"use strict";

const slashCommand = require("../../interaction/social/rizz");

module.exports = {
    name: "rizz",
    aliases: ["charm"],
    description: "Rate a user's charm and reveal their rizz tier.",
    category: "Social & Fun",
    permissions: { bot: [], user: [] },
    settings: { voice: false, player: false, current: false },
    devOnly: false,
    execute: slashCommand.executeMessage
};
