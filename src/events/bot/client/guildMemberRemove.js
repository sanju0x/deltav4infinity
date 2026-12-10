"use strict";
module.exports = { name: "guildMemberRemove", execute: (client, guild, member) => require("../../../functions/ui/greetings").greet(client, guild, member, "goodbye") };
