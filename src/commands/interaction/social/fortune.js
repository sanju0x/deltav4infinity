"use strict";

const crypto = require("node:crypto");
const path = require("node:path");
const { createCanvas, loadImage } = require("@napi-rs/canvas");
const fortunes = ["A small decision this week will unlock a surprisingly big opportunity.", "Something nearly abandoned will become one of the year's best wins.", "A random idea becomes valuable the moment it is taken seriously.", "An ordinary day will turn into a story worth retelling.", "What looks like bad timing will quietly work in your favor.", "A new connection will answer a question you have not asked yet.", "The next brave choice will be rewarded faster than expected."];
const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const rarities = ["Common", "Rare", "Rare", "Epic", "Epic", "Legendary"];
const chaosArgs = (args) => args.some((arg) => ["chaos", "random", "reroll", "--chaos", "--random"].includes(String(arg).toLowerCase()));
const targetId = (args, fallback) => args.map((arg) => String(arg).replace(/[^0-9]/g, "")).find((id) => /^\d{17,20}$/.test(id)) || fallback;
const nameOf = (user) => String(user?.globalName || user?.username || user?.tag || "Fortune seeker").replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 40);

function wrapText(ctx, text, maxWidth, x, startY, lineHeight) {
    let line = "";
    let y = startY;
    for (const word of String(text).split(" ")) {
        const next = line ? `${line} ${word}` : word;
        if (line && ctx.measureText(next).width > maxWidth) {
            ctx.fillText(line, x, y);
            line = word;
            y += lineHeight;
        } else line = next;
    }
    ctx.fillText(line, x, y);
}

function coverArt(ctx, image, width, height) {
    const scale = Math.max(width / image.width, height / image.height);
    const drawWidth = image.width * scale;
    const drawHeight = image.height * scale;
    ctx.drawImage(image, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);
}

function rounded(ctx, x, y, width, height, radius, fill, stroke) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
}

async function fortuneCanvas(name, fortune, luckyNumber, luckyDay, rarity) {
    const width = 1400;
    const height = 720;
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext("2d");
    const accent = ({ Common: "#9da9c8", Rare: "#68baff", Epic: "#c28bff", Legendary: "#ffd36b" })[rarity];
    const art = await loadImage(path.join(__dirname, "../../../assets/social/fortune-bg.png")).catch(() => null);

    const background = ctx.createLinearGradient(0, 0, width, height);
    background.addColorStop(0, "#090615");
    background.addColorStop(.55, "#211038");
    background.addColorStop(1, "#080812");
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
    if (art) { ctx.save(); ctx.globalAlpha = .31; coverArt(ctx, art, width, height); ctx.restore(); }
    const veil = ctx.createLinearGradient(0, 0, width, 0);
    veil.addColorStop(0, "rgba(5,4,14,.90)");
    veil.addColorStop(.58, "rgba(13,7,27,.68)");
    veil.addColorStop(1, "rgba(5,5,13,.76)");
    ctx.fillStyle = veil;
    ctx.fillRect(0, 0, width, height);

    const glow = ctx.createRadialGradient(1080, 350, 20, 1080, 350, 370);
    glow.addColorStop(0, `${accent}42`);
    glow.addColorStop(.45, `${accent}12`);
    glow.addColorStop(1, `${accent}00`);
    ctx.fillStyle = glow;
    ctx.fillRect(700, 0, 700, height);

    ctx.lineWidth = 1.5;
    rounded(ctx, 54, 48, 1292, 624, 34, "rgba(10,7,22,.68)", `${accent}40`);
    ctx.fillStyle = accent;
    ctx.fillRect(54, 48, 8, 624);
    ctx.fillStyle = accent;
    ctx.font = "700 17px sans-serif";
    ctx.fillText(`DELTA ORACLE  /  ${rarity.toUpperCase()} SIGNAL`, 108, 112);
    ctx.fillStyle = "#fffaff";
    ctx.font = "800 72px sans-serif";
    ctx.fillText("FORTUNE", 104, 204);
    const fortuneWidth = ctx.measureText("FORTUNE").width;
    ctx.fillStyle = "rgba(226,217,243,.58)";
    ctx.font = "300 72px sans-serif";
    ctx.fillText("FILE", 104 + fortuneWidth + 22, 204);

    rounded(ctx, 108, 244, 520, 68, 16, "rgba(255,255,255,.05)", "rgba(255,255,255,.08)");
    ctx.fillStyle = "#968ba9";
    ctx.font = "700 14px sans-serif";
    ctx.fillText("SEEKER", 136, 270);
    ctx.fillStyle = "#f8f2ff";
    let nameSize = 27;
    do { ctx.font = `600 ${nameSize}px sans-serif`; nameSize -= 2; } while (nameSize > 18 && ctx.measureText(name).width > 450);
    ctx.fillText(name, 136, 298);

    ctx.fillStyle = "#958ba7";
    ctx.font = "700 14px sans-serif";
    ctx.fillText("TRANSMISSION", 108, 380);
    ctx.fillStyle = "#f5f0fb";
    ctx.font = "500 31px sans-serif";
    wrapText(ctx, fortune, 545, 108, 425, 46);

    const cx = 1065, cy = 337;
    ctx.strokeStyle = `${accent}28`;
    ctx.lineWidth = 2;
    for (const radius of [108, 154, 204, 252]) { ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.stroke(); }
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 12; i++) {
        ctx.rotate(Math.PI / 6);
        ctx.fillStyle = i % 3 === 0 ? accent : `${accent}70`;
        ctx.beginPath(); ctx.arc(0, -220, i % 3 === 0 ? 4 : 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    rounded(ctx, 910, 252, 310, 170, 32, "rgba(8,6,17,.72)", `${accent}48`);
    ctx.textAlign = "center";
    ctx.fillStyle = "#9f95b2";
    ctx.font = "700 14px sans-serif";
    ctx.fillText("LUCKY NUMBER", 1065, 298);
    ctx.fillStyle = accent;
    ctx.shadowColor = accent;
    ctx.shadowBlur = 24;
    ctx.font = "800 96px sans-serif";
    ctx.fillText(String(luckyNumber), 1065, 390);
    ctx.shadowBlur = 0;
    rounded(ctx, 875, 466, 380, 94, 22, "rgba(255,255,255,.05)", "rgba(255,255,255,.08)");
    ctx.fillStyle = "#9389a6";
    ctx.font = "700 13px sans-serif";
    ctx.fillText("FORTUNATE DAY", 1065, 498);
    ctx.fillStyle = "#fffaff";
    ctx.font = "700 32px sans-serif";
    ctx.fillText(String(luckyDay), 1065, 538);

    rounded(ctx, 108, 588, 520, 34, 17, "rgba(255,255,255,.05)");
    const rarityBar = ctx.createLinearGradient(108, 0, 628, 0);
    rarityBar.addColorStop(0, `${accent}80`);
    rarityBar.addColorStop(1, accent);
    rounded(ctx, 108, 588, ({ Common: .35, Rare: .55, Epic: .78, Legendary: 1 })[rarity] * 520, 34, 17, rarityBar);
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(255,255,255,.72)";
    ctx.font = "700 12px sans-serif";
    ctx.fillText("RARITY SIGNAL", 122, 610);
    return { file: { file: canvas.toBuffer("image/png"), name: "fortune-card.png" } };
}

function rngFor(id, chaos) { const bytes = chaos ? crypto.randomBytes(32) : crypto.createHash("sha256").update(`fortune:${id}:${new Date().toISOString().slice(0, 10)}`).digest(); let i = 0; return () => { const value = bytes.readUInt32BE(i % 28) / 0x100000000; i += 4; return value; }; }
const pick = (rng, list) => list[Math.floor(rng() * list.length)];
function resultFor(id, chaos) { const rng = rngFor(id, chaos); return { chaos, fortune: pick(rng, fortunes), number: Math.floor(rng() * 99) + 1, day: pick(rng, days), rarity: pick(rng, rarities) }; }
function content(id, result, file) { const accent = ({ Common: 0x9da9c8, Rare: 0x68baff, Epic: 0xc28bff, Legendary: 0xffd36b })[result.rarity]; return { flags: 32768, allowedMentions: { everyone: false, users: false, roles: false }, components: [{ type: 17, accent_color: accent, components: [
    { type: 10, content: `## Fortune\n<@${id}>` }, { type: 14, divider: true, spacing: 1 },
    { type: 10, content: `### ${result.rarity} fortune\n${result.fortune}` }, { type: 12, items: [{ media: { url: `attachment://${file.name}` } }] },
    { type: 10, content: `Lucky number: **${result.number}**\nLucky day: **${result.day}**` }, { type: 10, content: `-# ${result.chaos ? "Chaos reroll" : "Daily fortune"} · For entertainment only.` }
] }] }; }
async function render(user, chaos) { const result = resultFor(user.id, chaos); const card = await fortuneCanvas(nameOf(user), result.fortune, result.number, result.day, result.rarity); return { content: content(user.id, result, card.file), files: [card.file] }; }
async function execute(client, interaction) { const options = interaction.data.options || []; const id = options.find((o) => o.name === "user")?.value || interaction.member?.id || interaction.user?.id; const resolved = interaction.data.resolved?.users; const user = client.users.get(id) || resolved?.get?.(id) || resolved?.[id] || { id, username: "Unknown user" }; await interaction.defer(); const output = await render(user, options.find((o) => o.name === "mode")?.value === "chaos"); return interaction.createFollowup(output.content, output.files); }
async function executeMessage(client, message, args) { const id = targetId(args, message.author.id); const output = await render(client.users.get(id) || (id === message.author.id ? message.author : { id, username: "Unknown user" }), chaosArgs(args)); return message.channel.createMessage(output.content, output.files); }
module.exports = { data: { name: "fortune", description: "Reveal a fortune, lucky number, day, and rarity.", options: [{ name: "user", description: "User receiving the fortune", type: 6, required: false }, { name: "mode", description: "Daily result or a fresh chaos reroll", type: 3, required: false, choices: [{ name: "Daily fortune", value: "daily" }, { name: "Chaos reroll", value: "chaos" }] }] }, category: "Social & Fun", execute, executeMessage };
