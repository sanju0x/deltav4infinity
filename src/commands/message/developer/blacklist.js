"use strict";
const { manage, identity } = require("../../../database/helpers/botActivity");
const { panel } = require("../../../functions/core/prefixCommand");
module.exports = {
    name: "blacklist", category: "developer", ownerOnly: true,
    description: "Add, remove or list blocked users and servers.",
    async execute(client, message, args) {
        const [action, ...rest] = args;
        const kind = ["user", "server"].includes(rest[0]) ? rest.shift() : undefined;
        const reply = text => message.channel.createMessage(panel("Blacklist", text));
        if (action === "list") {
            const page = Number(rest[0] || 1);
            if (!Number.isInteger(page) || page < 1 || page > 1000000) return reply("Enter a valid page number.");
            const rows = await manage(action, kind, null, null, page);
            return reply(rows.length ? rows.map(row => `${row.kind} · ${row.name} · \`${row.id}\``).join("\n") + `\nPage ${page} · 20 entries per page` : "No entries on this page.");
        }
        const type = kind || "user";
        const id = rest[0]?.replace(/^<@!?(\d+)>$/, "$1");
        if (!["add", "remove"].includes(action) || !/^\d{17,20}$/.test(id || "")) return reply("Use `blacklist add|remove [user|server] <ID>` or `blacklist list [user|server] [page]`.");
        let entity = type === "server" ? client.guilds.get(id) : client.users.get(id);
        if (action === "add" && !entity && type === "user") entity = await client.getRESTUser(id).catch(() => null);
        await manage(action, type, id, identity(type, entity, id));
        return reply(`${type} ${id} is now ${action === "add" ? "blocked" : "unblocked"}.`);
    }
};
