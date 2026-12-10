"use strict";

const crypto = require("node:crypto");
const events = ["an unexpected invitation opens a new door", "a forgotten idea becomes surprisingly valuable", "a small risk creates a very big story", "someone notices the effort nobody else saw", "a random Tuesday becomes core-memory material", "the comeback arc officially begins"];
const times = ["Within 48 hours", "This week", "Before the month ends", "When least expected", "After one brave decision"];
const advice = ["Say yes before overthinking it.", "Keep the first draft; it matters.", "Trust the quiet opportunity.", "Let curiosity make the next move.", "Do not ignore the oddly specific coincidence."];

function rngFor(id, chaos) { const bytes = chaos ? crypto.randomBytes(32) : crypto.createHash("sha256").update(`future:${id}:${new Date().toISOString().slice(0, 10)}`).digest(); let i = 0; return () => { const value = bytes.readUInt32BE(i % 28) / 0x100000000; i += 4; return value; }; }
const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const chaosArgs = (args) => args.some((arg) => ["chaos", "random", "reroll", "--chaos", "--random"].includes(String(arg).toLowerCase()));
const findId = (args, fallback) => args.map((arg) => String(arg).replace(/[^0-9]/g, "")).find((id) => /^\d{17,20}$/.test(id)) || fallback;
function makePayload(id, chaos) { const rng = rngFor(id, chaos); const score = Math.floor(rng() * 100) + 1; const signal = ["Quiet", "Warming", "Promising", "Strong", "Destined"][Math.min(4, Math.floor(score / 20))]; return { flags: 32768, allowedMentions: { everyone: false, users: false, roles: false }, components: [{ type: 17, accent_color: 0x8b7cff, components: [
    { type: 10, content: `## Future Forecast\n<@${id}>` }, { type: 14, divider: true, spacing: 1 },
    { type: 10, content: `### ${score}% plot momentum\n${pick(rng, times)}, **${pick(rng, events)}**.` },
    { type: 10, content: `Best move: ${pick(rng, advice)}\nLuck signal: **${signal}**` },
    { type: 10, content: `-# ${chaos ? "Chaos reroll" : "Daily reading"} · For entertainment only.` }
] }] }; }
async function execute(client, interaction) { const options = interaction.data.options || []; const id = options.find((o) => o.name === "user")?.value || interaction.member?.id || interaction.user?.id; return interaction.createMessage(makePayload(id, options.find((o) => o.name === "mode")?.value === "chaos")); }
async function executeMessage(client, message, args) { return message.channel.createMessage(makePayload(findId(args, message.author.id), chaosArgs(args))); }
module.exports = { data: { name: "future", description: "Peek at a user's next big plot twist.", options: [{ name: "user", description: "User receiving the forecast", type: 6, required: false }, { name: "mode", description: "Daily result or a fresh chaos reroll", type: 3, required: false, choices: [{ name: "Daily reading", value: "daily" }, { name: "Chaos reroll", value: "chaos" }] }] }, category: "Social & Fun", execute, executeMessage };
