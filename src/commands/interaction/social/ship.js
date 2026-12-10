"use strict";

const crypto = require("node:crypto");
const { shipCard } = require("../../../functions/ui/shipCanvas");
const dynamics = ["chaos + damage control", "sunshine + mystery", "two masterminds, one plan", "best-friends-to-legends", "rivals with suspicious chemistry", "matching energy, different fonts", "the power duo nobody predicted"];
const dates = ["late-night food run", "competitive arcade night", "sunset road trip", "chaotic cooking challenge", "quiet café takeover", "concert in the front row"];
const chaosArgs = (args) => args.some((arg) => ["chaos", "random", "reroll", "--chaos", "--random"].includes(String(arg).toLowerCase()));
const idsFromArgs = (args) => args.map((arg) => String(arg).replace(/[^0-9]/g, "")).filter((id) => /^\d{17,20}$/.test(id));
const avatar = (user) => user?.dynamicAvatarURL?.("png", 256) || user?.avatarURL || null;
const nameOf = (user) => String(user?.globalName || user?.username || user?.tag || "Unknown user").replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 40);

function rngFor(ids, chaos) { const ordered = [...ids].sort(); const bytes = chaos ? crypto.randomBytes(32) : crypto.createHash("sha256").update(`ship:${ordered.join(":")}:${new Date().toISOString().slice(0, 10)}`).digest(); let i = 0; return () => { const value = bytes.readUInt32BE(i % 28) / 0x100000000; i += 4; return value; }; }
const pick = (rng, list) => list[Math.floor(rng() * list.length)];
function resultFor(ids, chaos) { const rng = rngFor(ids, chaos); const score = Math.floor(rng() * 100) + 1; const verdict = ["Different planets", "Slow burn", "Good chemistry", "Power duo", "Soul-sync"][Math.min(4, Math.floor(score / 20))]; return { score, verdict, dynamic: pick(rng, dynamics), date: pick(rng, dates), chaos }; }
function content(ids, result, file) { return { flags: 32768, allowedMentions: { everyone: false, users: false, roles: false }, components: [{ type: 17, accent_color: 0xff72b6, components: [
    { type: 10, content: `## Compatibility Lab\n<@${ids[0]}> × <@${ids[1]}>` }, { type: 14, divider: true, spacing: 1 },
    { type: 10, content: `### ${result.verdict}\nDynamic: **${result.dynamic}**.` }, { type: 12, items: [{ media: { url: `attachment://${file.name}` } }] },
    { type: 10, content: `Compatibility: **${result.score}%**\nIdeal hangout: **${result.date}**` }, { type: 10, content: `-# ${result.chaos ? "Chaos reroll" : "Daily match"} · For entertainment only.` }
] }] }; }
async function render(users, chaos) { const ids = users.map((user) => user.id); const result = resultFor(ids, chaos); const card = await shipCard({ name: nameOf(users[0]), avatar: avatar(users[0]) }, { name: nameOf(users[1]), avatar: avatar(users[1]) }, result.score); return { content: content(ids, result, card.file), files: [card.file] }; }
function resolvedUser(client, resolved, id, fallback) { return client.users.get(id) || resolved?.get?.(id) || resolved?.[id] || (fallback?.id === id ? fallback : { id, username: "Unknown user" }); }
async function execute(client, interaction) { const options = interaction.data.options || []; const actor = interaction.member?.user || interaction.user || interaction.member; const firstId = options.find((o) => o.name === "user1")?.value; const secondId = options.find((o) => o.name === "user2")?.value; const resolved = interaction.data.resolved?.users; const users = secondId ? [resolvedUser(client, resolved, firstId, actor), resolvedUser(client, resolved, secondId, actor)] : [actor, resolvedUser(client, resolved, firstId, actor)]; await interaction.defer(); const output = await render(users, options.find((o) => o.name === "mode")?.value === "chaos"); return interaction.createFollowup(output.content, output.files); }
async function executeMessage(client, message, args) { const ids = idsFromArgs(args); const users = ids.length > 1 ? [client.users.get(ids[0]) || { id: ids[0] }, client.users.get(ids[1]) || { id: ids[1] }] : [message.author, client.users.get(ids[0]) || (ids[0] ? { id: ids[0] } : message.author)]; const output = await render(users, chaosArgs(args)); return message.channel.createMessage(output.content, output.files); }
module.exports = { data: { name: "ship", description: "Test two users' compatibility and duo dynamic.", options: [{ name: "user1", description: "User to pair with you (or with user2)", type: 6, required: true }, { name: "user2", description: "Optional second user for a custom pair", type: 6, required: false }, { name: "mode", description: "Daily result or a fresh chaos reroll", type: 3, required: false, choices: [{ name: "Daily match", value: "daily" }, { name: "Chaos reroll", value: "chaos" }] }] }, category: "Social & Fun", execute, executeMessage };
