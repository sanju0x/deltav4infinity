"use strict";

const slashCommand = require("../../interaction/social/wanted");

module.exports = {
    name: "wanted",
    aliases: ["bounty"],
    description: "Create a wanted notice with a crime and bounty.",
    category: "Social & Fun",
    permissions: { bot: [], user: [] },
    settings: { voice: false, player: false, current: false },
    devOnly: false,
    execute: slashCommand.executeMessage
};
