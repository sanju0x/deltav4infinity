"use strict";

const crypto = require("node:crypto");
const jobs = ["Professional Plot-Twist Consultant", "Chief Vibe Officer", "AI Whisperer", "Luxury Island Reviewer", "Internet Archaeologist", "Space Tourism Director", "Celebrity Pet Manager", "Meme Market Analyst", "Digital Detective", "Dream Experience Designer"];
const skills = ["turning chaos into a plan", "reading the room instantly", "making impossible deadlines look casual", "spotting trends before everyone else", "convincing people with one perfect sentence", "finding the shortcut nobody documented"];
const perks = ["four-day weeks", "unlimited snacks", "a dramatic corner office", "work trips that feel illegal", "a personal robot assistant", "meetings replaced by voice notes"];

function rngFor(id, chaos) { const bytes = chaos ? crypto.randomBytes(32) : crypto.createHash("sha256").update(`futurejob:${id}:${new Date().toISOString().slice(0, 10)}`).digest(); let i = 0; return () => { const value = bytes.readUInt32BE(i % 28) / 0x100000000; i += 4; return value; }; }
const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const chaosArgs = (args) => args.some((arg) => ["chaos", "random", "reroll", "--chaos", "--random"].includes(String(arg).toLowerCase()));
const findId = (args, fallback) => args.map((arg) => String(arg).replace(/[^0-9]/g, "")).find((id) => /^\d{17,20}$/.test(id)) || fallback;
function makePayload(id, chaos) { const rng = rngFor(id, chaos); const score = Math.floor(rng() * 100) + 1; return { flags: 32768, allowedMentions: { everyone: false, users: false, roles: false }, components: [{ type: 17, accent_color: 0x45d6a8, components: [
    { type: 10, content: `## Future Career File\n<@${id}>` }, { type: 14, divider: true, spacing: 1 },
    { type: 10, content: `### ${pick(rng, jobs)}\nHired for **${pick(rng, skills)}**.` },
    { type: 10, content: `Career fit: **${score}%**\nTop perk: **${pick(rng, perks)}**` },
    { type: 10, content: `-# ${chaos ? "Chaos reroll" : "Daily reading"} · For entertainment only.` }
] }] }; }
async function execute(client, interaction) { const options = interaction.data.options || []; const id = options.find((o) => o.name === "user")?.value || interaction.member?.id || interaction.user?.id; return interaction.createMessage(makePayload(id, options.find((o) => o.name === "mode")?.value === "chaos")); }
async function executeMessage(client, message, args) { return message.channel.createMessage(makePayload(findId(args, message.author.id), chaosArgs(args))); }
module.exports = { data: { name: "futurejob", description: "Discover a user's hilariously accurate future career.", options: [{ name: "user", description: "User receiving the career reading", type: 6, required: false }, { name: "mode", description: "Daily result or a fresh chaos reroll", type: 3, required: false, choices: [{ name: "Daily reading", value: "daily" }, { name: "Chaos reroll", value: "chaos" }] }] }, category: "Social & Fun", execute, executeMessage };
