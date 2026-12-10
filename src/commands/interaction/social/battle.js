"use strict";

const crypto = require("node:crypto");
const moves = ["a perfectly timed counter", "an impossible comeback", "the forbidden combo", "a devastating one-liner", "pure protagonist energy", "a suspicious amount of luck"];
const arenas = ["Neon Rooftop", "Group Chat Colosseum", "Midnight Arcade", "Cosmic Food Court", "Abandoned Theme Park", "Final-Boss Parking Lot"];
const chaosArgs = (args) => args.some((arg) => ["chaos", "random", "reroll", "--chaos", "--random"].includes(String(arg).toLowerCase()));
const idsFromArgs = (args) => args.map((arg) => String(arg).replace(/[^0-9]/g, "")).filter((id) => /^\d{17,20}$/.test(id));

function rngFor(ids, chaos) { const bytes = chaos ? crypto.randomBytes(32) : crypto.createHash("sha256").update(`battle:${ids.join(":")}:${new Date().toISOString().slice(0, 10)}`).digest(); let i = 0; return () => { const value = bytes.readUInt32BE(i % 28) / 0x100000000; i += 4; return value; }; }
const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const number = (rng, min, max) => Math.floor(rng() * (max - min + 1)) + min;
function makePayload(firstId, secondId, chaos) {
    const rng = rngFor([firstId, secondId], chaos);
    const stats = [0, 1].map(() => ({ power: number(rng, 20, 100), strategy: number(rng, 20, 100), luck: number(rng, 20, 100) }));
    const totals = stats.map((item) => item.power + item.strategy + item.luck);
    const winner = totals[0] >= totals[1] ? firstId : secondId;
    return { flags: 32768, allowedMentions: { everyone: false, users: false, roles: false }, components: [{ type: 17, accent_color: 0xf05252, components: [
        { type: 10, content: `## Battle · ${pick(rng, arenas)}\n<@${firstId}> ⚔ <@${secondId}>` }, { type: 14, divider: true, spacing: 1 },
        { type: 10, content: `### <@${winner}> wins\nFinishing move: **${pick(rng, moves)}**.` },
        { type: 10, content: `<@${firstId}> · PWR **${stats[0].power}** · STR **${stats[0].strategy}** · LCK **${stats[0].luck}** · Total **${totals[0]}**\n<@${secondId}> · PWR **${stats[1].power}** · STR **${stats[1].strategy}** · LCK **${stats[1].luck}** · Total **${totals[1]}**` },
        { type: 10, content: `-# ${chaos ? "Chaos reroll" : "Daily battle"} · For entertainment only.` }
    ] }] };
}
function missingOpponent() { return { flags: 32768, components: [{ type: 17, accent_color: 0xed4245, components: [{ type: 10, content: "## Battle needs an opponent" }, { type: 14, divider: true, spacing: 1 }, { type: 10, content: "Mention another user to begin.\n-# Add `chaos` for a fresh rematch." }] }] }; }
async function execute(client, interaction) { const options = interaction.data.options || []; const firstId = interaction.member?.id || interaction.user?.id; const secondId = options.find((o) => o.name === "opponent")?.value; return interaction.createMessage(makePayload(firstId, secondId, options.find((o) => o.name === "mode")?.value === "chaos")); }
async function executeMessage(client, message, args) { const ids = idsFromArgs(args); if (!ids[0]) return message.channel.createMessage(missingOpponent()); return message.channel.createMessage(makePayload(message.author.id, ids[0], chaosArgs(args))); }
module.exports = { data: { name: "battle", description: "Battle another user with power, luck, and strategy.", options: [{ name: "opponent", description: "User you want to battle", type: 6, required: true }, { name: "mode", description: "Daily result or a fresh chaos rematch", type: 3, required: false, choices: [{ name: "Daily battle", value: "daily" }, { name: "Chaos rematch", value: "chaos" }] }] }, category: "Social & Fun", execute, executeMessage };
