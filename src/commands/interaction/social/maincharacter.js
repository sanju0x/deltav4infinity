"use strict";

const crypto = require("node:crypto");
const tropes = ["The Reluctant Hero", "The Charming Wildcard", "The Quiet Mastermind", "The Comeback Legend", "The Chaos Coordinator", "The Secret Softie", "The Scene Stealer"];
const scenes = ["walking away as something explodes", "arriving exactly when the beat drops", "winning the argument with one look", "turning a setback into a montage", "giving the speech everyone remembers", "revealing the plan was working all along"];
const soundtracks = ["synthwave confidence", "orchestral comeback", "late-night R&B", "indie road-trip anthem", "bass-heavy entrance music", "soft piano before the plot twist"];

function rngFor(id, chaos) { const bytes = chaos ? crypto.randomBytes(32) : crypto.createHash("sha256").update(`maincharacter:${id}:${new Date().toISOString().slice(0, 10)}`).digest(); let i = 0; return () => { const value = bytes.readUInt32BE(i % 28) / 0x100000000; i += 4; return value; }; }
const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const chaosArgs = (args) => args.some((arg) => ["chaos", "random", "reroll", "--chaos", "--random"].includes(String(arg).toLowerCase()));
const findId = (args, fallback) => args.map((arg) => String(arg).replace(/[^0-9]/g, "")).find((id) => /^\d{17,20}$/.test(id)) || fallback;
function makePayload(id, chaos) { const rng = rngFor(id, chaos); const score = Math.floor(rng() * 100) + 1; return { flags: 32768, allowedMentions: { everyone: false, users: false, roles: false }, components: [{ type: 17, accent_color: 0xffc857, components: [
    { type: 10, content: `## Main Character Index\n<@${id}>` }, { type: 14, divider: true, spacing: 1 },
    { type: 10, content: `### ${pick(rng, tropes)}\nSignature scene: **${pick(rng, scenes)}**.` },
    { type: 10, content: `Screen presence: **${score}%**\nSoundtrack: **${pick(rng, soundtracks)}**` },
    { type: 10, content: `-# ${chaos ? "Chaos reroll" : "Daily reading"} · For entertainment only.` }
] }] }; }
async function execute(client, interaction) { const options = interaction.data.options || []; const id = options.find((o) => o.name === "user")?.value || interaction.member?.id || interaction.user?.id; return interaction.createMessage(makePayload(id, options.find((o) => o.name === "mode")?.value === "chaos")); }
async function executeMessage(client, message, args) { return message.channel.createMessage(makePayload(findId(args, message.author.id), chaosArgs(args))); }
module.exports = { data: { name: "maincharacter", description: "Measure a user's main-character energy and trope.", options: [{ name: "user", description: "User to analyze", type: 6, required: false }, { name: "mode", description: "Daily result or a fresh chaos reroll", type: 3, required: false, choices: [{ name: "Daily reading", value: "daily" }, { name: "Chaos reroll", value: "chaos" }] }] }, category: "Social & Fun", execute, executeMessage };
