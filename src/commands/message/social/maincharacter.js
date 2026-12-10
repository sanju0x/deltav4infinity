"use strict";

const slashCommand = require("../../interaction/social/maincharacter");

module.exports = {
    name: "maincharacter",
    aliases: ["mc"],
    description: "Measure a user's main-character energy and trope.",
    category: "Social & Fun",
    permissions: { bot: [], user: [] },
    settings: { voice: false, player: false, current: false },
    devOnly: false,
    execute: slashCommand.executeMessage
};
