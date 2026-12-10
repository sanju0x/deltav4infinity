"use strict";

const { requirePlayer } = require("../music/musicGuards");

function panel(title, content, color = 0x5865f2) {
    return {
        flags: 32768,
        components: [{ type: 17, components: [
            { type: 10, content: `## ${title}` },
            { type: 14, divider: true, spacing: 1 },
            { type: 10, content: `-# ${content}` }
        ] }]
    };
}

function getOption(args, name) {
    const index = args.indexOf(name);
    return index === -1 ? undefined : args[index + 1];
}

function resolveMember(guild, value) {
    const id = String(value || "").replace(/[<@!>]/g, "");
    return guild?.members.get(id);
}

async function getPlayer(client, message, options) {
    const interactionLike = {
        guildID: message.guildID,
        member: message.member,
        createMessage: (payload) => message.channel.createMessage(payload)
    };
    return requirePlayer(client, interactionLike, options);
}

module.exports = { panel, getOption, getPlayer, resolveMember };
