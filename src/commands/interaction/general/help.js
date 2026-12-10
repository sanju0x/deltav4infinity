"use strict";

const emojis = require("../../../settings/emoji");

const INVITE_URL = "https://discord.com/oauth2/authorize?client_id=1284517036260855901&permissions=281357117712&scope=bot%20applications.commands";
const SUPPORT_URL = "https://discord.gg/udsFR6sTyy";
const VOTE_URL = "https://top.gg/bot/1284517036260855901/vote";
const POWERED_BY = "-# Powered by <:endercloud_light:1470080678535368798> **[Endercloud ↗](https://endercloud.in/)**";

function title(value) {
    return value.charAt(0).toUpperCase() + value.slice(1);
}

function categories(client) {
    const values = new Set(
        [...client.interactionCommands.values()]
            .filter(command => !command.ownerOnly)
            .map(command => command.category || "general")
    );
    return values.size ? [...values].sort((left, right) => left.localeCompare(right)) : ["general"];
}

function publicCommands(client) {
    return [...new Set(client.interactionCommands.values())].filter(command => !command.ownerOnly);
}

function hero(client, content) {
    const avatar = client.user?.dynamicAvatarURL?.("png", 256) || client.user?.avatarURL;
    if (!avatar) return { type: 10, content };
    return {
        type: 9,
        components: [{ type: 10, content }],
        accessory: {
            type: 11,
            media: { url: avatar },
            description: `${client.user?.username || "Bot"} avatar`
        }
    };
}

function categoryMenu(available, selected, requesterId) {
    return {
        type: 1,
        components: [{
            type: 3,
            custom_id: `help:category:${requesterId || "unknown"}`,
            placeholder: "Select a category to explore…",
            options: available.slice(0, 25).map(value => ({
                label: value === "home" ? "Home" : title(value),
                value,
                description: value === "home" ? "Return to the help menu" : `Browse ${title(value)} commands`,
                default: value === selected
            }))
        }]
    };
}

function panel(client, prefix, selected = "home", requesterId) {
    const categoryNames = categories(client);
    const available = ["home", ...categoryNames];
    const category = available.includes(selected) ? selected : "home";
    const commands = publicCommands(client);
    const botName = client.user?.username || "Delta";
    const requester = requesterId && requesterId !== "unknown" ? `<@${requesterId}>` : "a server member";
    const isHome = category === "home";

    if (isHome) {
        const categoryList = categoryNames.map(name => `> **${title(name)}**`).join("\n");
        const components = [
            hero(client, `## **Help — Menu**\nA powerful music and moderation bot delivering a smooth, high-quality Discord experience.`),
            { type: 10, content: `**${commands.length} commands**  •  **${categoryNames.length} categories**  •  Prefix: \`${prefix}\`` },
            { type: 14, divider: true, spacing: 1 },
            { type: 10, content: `### **Categories**\n${categoryList}` },
            { type: 10, content: `-# Requested by ${requester}\n${POWERED_BY}` },
            {
                type: 1,
                components: [
                    { type: 2, style: 5, label: "Invite", url: INVITE_URL },
                    { type: 2, style: 5, label: "Support", url: SUPPORT_URL },
                    { type: 2, style: 5, label: "Vote", url: VOTE_URL }
                ]
            },
            categoryMenu(available, category, requesterId),
            { type: 10, content: `-# ${emojis.info} **Hint:** Choose a category below to explore commands, then type \`/\` to view command options.` }
        ];
        return { category, components };
    }

    const categoryCommands = commands.filter(command => (command.category || "general") === category);
    const commandList = categoryCommands.length
        ? categoryCommands.map(command => `**/${command.data.name}** — ${command.data.description || "No description available."}`).join("\n")
        : "No commands are available in this category.";
    const components = [
        hero(client, `## **${title(category)} Commands**\nBrowse the commands available in this category.`),
        { type: 10, content: `${emojis.info} **${categoryCommands.length} command${categoryCommands.length === 1 ? "" : "s"}** available.` },
        { type: 14, divider: true, spacing: 1 },
        { type: 10, content: commandList },
        { type: 14, divider: true, spacing: 1 },
        { type: 10, content: `-# Requested by ${requester}\n${POWERED_BY}` },
        categoryMenu(available, category, requesterId),
        { type: 10, content: `-# ${emojis.info} **Hint:** Run a command with \`/command\`; Discord will show its required and optional fields.` }
    ];
    return { category, components };
}

module.exports = {
    data: { name: "help", description: "Browse commands by category with a dropdown menu." },
    category: "general",
    permissions: { bot: [], user: [] },
    settings: { voice: false, player: false, current: false },
    devOnly: false,
    panel,
    categories,
    async execute(client, interaction) {
        const { scheduleInteractionTimeout } = require("../../../functions/core/interactionTimeout");
        const requesterId = interaction.member?.id || interaction.user?.id;
        await interaction.createMessage({
            flags: 32768,
            allowedMentions: { users: false },
            components: [{ type: 17, components: panel(client, "/", "home", requesterId).components }]
        });
        scheduleInteractionTimeout(interaction, "help");
    }
};
