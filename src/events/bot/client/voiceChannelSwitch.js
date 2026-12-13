"use strict";

const { scheduleTwentyFourSevenRejoin } = require("../../../functions/music/twentyFourSeven");

module.exports = {
    name: "voiceChannelSwitch",
    execute(client, member) {
        if (member?.id !== client.user.id || !member.guild) return;
        scheduleTwentyFourSevenRejoin(client, member.guild.id);
    }
};
