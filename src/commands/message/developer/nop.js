"use strict";

const {
    addNoPrefixUser,
    removeNoPrefixUser,
    listNoPrefixUsers
} = require("../../../database/helpers/noPrefixUsers");

function userId(input) {
    const id = input?.replace(/[<@!>]/g, "");
    return /^\d{17,20}$/.test(id || "") ? id : null;
}

function reply(message, title, content, color = 0x5865F2) {
    return message.channel.createMessage({
        flags: 32768,
        components: [{
            type: 17,
            components: [
                { type: 10, content: `## ${title}` },
                { type: 14, divider: true, spacing: 1 },
                { type: 10, content: `-# ${content}` }
            ]
        }]
    });
}

module.exports = {
    name: "nop",
    aliases: ["noprefix"],
    ownerOnly: true,
    description: "Manage users allowed to invoke prefix commands without a prefix.",

    async execute(client, message, args) {
        const action = args.shift()?.toLowerCase();
        if (action === "list") {
            const users = listNoPrefixUsers();
            return reply(
                message,
                "No-prefix users",
                users.length ? users.map((user, index) => `${index + 1}. <@${user.user_id}> (added by <@${user.added_by}>)`).join("\n") : "No users can use commands without a prefix."
            );
        }

        const targetId = userId(args[0]);
        if (!targetId || !["add", "remove"].includes(action)) {
            return reply(message, "No-prefix usage", "Use `nop add <user>` to allow a user, `nop remove <user>` to revoke access, or `nop list` to view allowed users.", 0xED4245);
        }

        if (action === "add") {
            addNoPrefixUser(targetId, message.author.id);
            return reply(message, "No-prefix enabled", `<@${targetId}> can now invoke registered prefix commands without the server prefix.`, 0x57F287);
        }

        const removed = removeNoPrefixUser(targetId);
        return reply(message, removed ? "No-prefix removed" : "No-prefix user not found", removed ? `Revoked no-prefix access for <@${targetId}>.` : `<@${targetId}> did not have no-prefix access.`, removed ? 0x57F287 : 0xFEE75C);
    }
};
