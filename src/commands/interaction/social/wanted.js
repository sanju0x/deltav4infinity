"use strict";

const crypto = require("node:crypto");
const { wantedCanvas } = require("../../../functions/ui/wantedCanvas");
const reasons = ["stealing everyone's attention", "being suspiciously iconic", "causing excessive main-character moments", "breaking the local vibe limit", "operating without a charisma license", "starting chaos and looking innocent", "making the group chat unproductive"];
const statuses = ["Approach with snacks", "Do not challenge to a vibe-off", "Last seen looking unbothered", "Considered charming and dangerous", "May be hiding in the group chat"];
const chaosArgs = (args) => args.some((arg) => ["chaos", "random", "reroll", "--chaos", "--random"].includes(String(arg).toLowerCase()));
const targetId = (args, fallback) => args.map((arg) => String(arg).replace(/[^0-9]/g, "")).find((id) => /^\d{17,20}$/.test(id)) || fallback;
const nameOf = (user) => String(user?.globalName || user?.username || user?.tag || "Unknown user").replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 40);

function rngFor(id, chaos) { const bytes = chaos ? crypto.randomBytes(32) : crypto.createHash("sha256").update(`wanted:${id}:${new Date().toISOString().slice(0, 10)}`).digest(); let i = 0; return () => { const value = bytes.readUInt32BE(i % 28) / 0x100000000; i += 4; return value; }; }
const pick = (rng, list) => list[Math.floor(rng() * list.length)];
function resultFor(id, chaos) { const rng = rngFor(id, chaos); const score = Math.floor(rng() * 100) + 1; return { score, chaos, bounty: (Math.floor(rng() * 990) + 10) * 100, reason: pick(rng, reasons), status: pick(rng, statuses), tier: ["Petty", "Notable", "Serious", "Severe", "Iconic"][Math.min(4, Math.floor(score / 20))] }; }
function content(id, result, file) { return { flags: 32768, allowedMentions: { everyone: false, users: false, roles: false }, components: [{ type: 17, accent_color: 0xe59645, components: [
    { type: 10, content: `## Wanted\n<@${id}>` }, { type: 14, divider: true, spacing: 1 },
    { type: 10, content: `### ${result.bounty.toLocaleString("en-US")} coin bounty\nCharged with **${result.reason}**.` }, { type: 12, items: [{ media: { url: `attachment://${file.name}` } }] },
    { type: 10, content: `Threat level: **${result.tier}**\nNotice: **${result.status}**` }, { type: 10, content: `-# ${result.chaos ? "Chaos reroll" : "Daily notice"} · For entertainment only.` }
] }] }; }
async function render(user, chaos) { const result = resultFor(user.id, chaos); const card = await wantedCanvas(nameOf(user), result.bounty, result.reason); return { content: content(user.id, result, card.file), files: [card.file] }; }
async function execute(client, interaction) { const options = interaction.data.options || []; const id = options.find((o) => o.name === "user")?.value || interaction.member?.id || interaction.user?.id; const resolved = interaction.data.resolved?.users; const user = client.users.get(id) || resolved?.get?.(id) || resolved?.[id] || { id, username: "Unknown user" }; await interaction.defer(); const output = await render(user, options.find((o) => o.name === "mode")?.value === "chaos"); return interaction.createFollowup(output.content, output.files); }
async function executeMessage(client, message, args) { const id = targetId(args, message.author.id); const output = await render(client.users.get(id) || (id === message.author.id ? message.author : { id, username: "Unknown user" }), chaosArgs(args)); return message.channel.createMessage(output.content, output.files); }
module.exports = { data: { name: "wanted", description: "Create a wanted notice with a crime and bounty.", options: [{ name: "user", description: "User to feature", type: 6, required: false }, { name: "mode", description: "Daily result or a fresh chaos reroll", type: 3, required: false, choices: [{ name: "Daily notice", value: "daily" }, { name: "Chaos reroll", value: "chaos" }] }] }, category: "Social & Fun", execute, executeMessage };
