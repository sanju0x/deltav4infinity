"use strict";

const crypto = require("node:crypto");
const powers = ["Probability Bending", "Perfect Comeback Timing", "Emotional Wi-Fi", "Instant Skill Download", "Plot Armor Projection", "Time Pause During Deadlines", "Lie-Detector Vision", "Teleportation to Snacks"];
const weaknesses = ["only works after coffee", "fails when someone says 'quick meeting'", "needs dramatic background music", "has a three-business-day cooldown", "activates at the least convenient moment", "is powered entirely by spite"];
const uses = ["saving the group project", "escaping awkward conversations", "finding lost things", "winning impossible arguments", "making entrances unforgettable", "protecting the group chat"];

function rngFor(id, chaos) { const bytes = chaos ? crypto.randomBytes(32) : crypto.createHash("sha256").update(`secretpower:${id}:${new Date().toISOString().slice(0, 10)}`).digest(); let i = 0; return () => { const value = bytes.readUInt32BE(i % 28) / 0x100000000; i += 4; return value; }; }
const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const chaosArgs = (args) => args.some((arg) => ["chaos", "random", "reroll", "--chaos", "--random"].includes(String(arg).toLowerCase()));
const findId = (args, fallback) => args.map((arg) => String(arg).replace(/[^0-9]/g, "")).find((id) => /^\d{17,20}$/.test(id)) || fallback;
function makePayload(id, chaos) { const rng = rngFor(id, chaos); const score = Math.floor(rng() * 100) + 1; return { flags: 32768, allowedMentions: { everyone: false, users: false, roles: false }, components: [{ type: 17, accent_color: 0xb66dff, components: [
    { type: 10, content: `## Classified Power Scan\n<@${id}>` }, { type: 14, divider: true, spacing: 1 },
    { type: 10, content: `### ${pick(rng, powers)}\nMost useful for **${pick(rng, uses)}**.` },
    { type: 10, content: `Mastery: **${score}%**\nWeakness: **${pick(rng, weaknesses)}**` },
    { type: 10, content: `-# ${chaos ? "Chaos reroll" : "Daily reading"} · For entertainment only.` }
] }] }; }
async function execute(client, interaction) { const options = interaction.data.options || []; const id = options.find((o) => o.name === "user")?.value || interaction.member?.id || interaction.user?.id; return interaction.createMessage(makePayload(id, options.find((o) => o.name === "mode")?.value === "chaos")); }
async function executeMessage(client, message, args) { return message.channel.createMessage(makePayload(findId(args, message.author.id), chaosArgs(args))); }
module.exports = { data: { name: "secretpower", description: "Reveal a hidden power, mastery, and weakness.", options: [{ name: "user", description: "User to scan", type: 6, required: false }, { name: "mode", description: "Daily result or a fresh chaos reroll", type: 3, required: false, choices: [{ name: "Daily reading", value: "daily" }, { name: "Chaos reroll", value: "chaos" }] }] }, category: "Social & Fun", execute, executeMessage };
