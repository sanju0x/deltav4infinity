"use strict";

const crypto = require("node:crypto");
const { rizzCanvas } = require("../../../functions/ui/rizzCanvas");
const lines = ["Can turn awkward silence into a plot twist.", "Their confidence arrives five minutes early.", "One smile and the group chat needs a debrief.", "Smooth delivery with unpredictable critical hits.", "Dangerously good at making conversations memorable."];
const styles = ["effortless", "golden-retriever", "mysterious", "chaotic", "soft-spoken", "cinematic"];
const tiers = ["Loading...", "Low-key", "Smooth", "Dangerous", "Legendary"];

function randomFor(id, chaos) { const bytes = chaos ? crypto.randomBytes(32) : crypto.createHash("sha256").update(`rizz:${id}:${new Date().toISOString().slice(0, 10)}`).digest(); let i = 0; return () => { const value = bytes.readUInt32BE(i % 28) / 0x100000000; i += 4; return value; }; }
const pick = (rng, values) => values[Math.floor(rng() * values.length)];
const chaosArgs = (args) => args.some((arg) => ["chaos", "random", "reroll", "--chaos", "--random"].includes(String(arg).toLowerCase()));
const targetId = (args, fallback) => args.map((arg) => String(arg).replace(/[^0-9]/g, "")).find((id) => /^\d{17,20}$/.test(id)) || fallback;
const nameOf = (user) => String(user?.globalName || user?.username || user?.tag || "Unknown user").replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 40);

function resultFor(id, chaos) { const rng = randomFor(id, chaos); const score = Math.floor(rng() * 100) + 1; return { score, chaos, line: pick(rng, lines), style: pick(rng, styles), tier: tiers[Math.min(4, Math.floor(score / 20))] }; }
function content(id, result, file) { return { flags: 32768, allowedMentions: { everyone: false, users: false, roles: false }, components: [{ type: 17, accent_color: 0xff6fae, components: [
    { type: 10, content: `## Rizz Report\n<@${id}>` }, { type: 14, divider: true, spacing: 1 },
    { type: 10, content: `### ${result.tier}\n${result.line}` }, { type: 12, items: [{ media: { url: `attachment://${file.name}` } }] },
    { type: 10, content: `Style: **${result.style}**\nCharm: **${result.score}%**` }, { type: 10, content: `-# ${result.chaos ? "Chaos reroll" : "Daily reading"} · For entertainment only.` }
] }] }; }
async function render(user, chaos) { const result = resultFor(user.id, chaos); const card = await rizzCanvas(nameOf(user), result.score, result.tier); return { content: content(user.id, result, card.file), files: [card.file] }; }
async function execute(client, interaction) { const options = interaction.data.options || []; const id = options.find((o) => o.name === "user")?.value || interaction.member?.id || interaction.user?.id; const resolved = interaction.data.resolved?.users; const user = client.users.get(id) || resolved?.get?.(id) || resolved?.[id] || { id, username: "Unknown user" }; await interaction.defer(); const output = await render(user, options.find((o) => o.name === "mode")?.value === "chaos"); return interaction.createFollowup(output.content, output.files); }
async function executeMessage(client, message, args) { const id = targetId(args, message.author.id); const output = await render(client.users.get(id) || (id === message.author.id ? message.author : { id, username: "Unknown user" }), chaosArgs(args)); return message.channel.createMessage(output.content, output.files); }
module.exports = { data: { name: "rizz", description: "Rate a user's charm and reveal their rizz tier.", options: [{ name: "user", description: "User to rate", type: 6, required: false }, { name: "mode", description: "Daily result or a fresh chaos reroll", type: 3, required: false, choices: [{ name: "Daily reading", value: "daily" }, { name: "Chaos reroll", value: "chaos" }] }] }, category: "Social & Fun", execute, executeMessage };
