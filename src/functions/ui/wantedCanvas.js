"use strict";

const path = require("node:path");
const { createCanvas, loadImage } = require("@napi-rs/canvas");

const WIDTH = 1400;
const HEIGHT = 720;

function cover(ctx, image) { const scale = Math.max(WIDTH / image.width, HEIGHT / image.height); const w = image.width * scale; const h = image.height * scale; ctx.drawImage(image, (WIDTH - w) / 2, (HEIGHT - h) / 2, w, h); }
function fitText(ctx, text, maxWidth, startSize, weight = 700, family = "sans-serif") { let size = startSize; do { ctx.font = `${weight} ${size}px ${family}`; size -= 2; } while (size > 18 && ctx.measureText(text).width > maxWidth); }
function rounded(ctx, x, y, w, h, r, fill, stroke) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); } }

function drawTarget(ctx, x, y) {
    ctx.save();
    ctx.strokeStyle = "rgba(255,203,119,.24)"; ctx.lineWidth = 2;
    for (const radius of [48, 86, 126]) { ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(x - 158, y); ctx.lineTo(x + 158, y); ctx.moveTo(x, y - 158); ctx.lineTo(x, y + 158); ctx.stroke();
    ctx.fillStyle = "#f5b85d"; ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
}

async function wantedCanvas(target, bounty, reason) {
    const canvas = createCanvas(WIDTH, HEIGHT);
    const ctx = canvas.getContext("2d");
    const art = await loadImage(path.join(__dirname, "../../../assets/social/wanted-bg.png")).catch(() => null);

    const base = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
    base.addColorStop(0, "#22100a"); base.addColorStop(.55, "#4a2412"); base.addColorStop(1, "#170c09");
    ctx.fillStyle = base; ctx.fillRect(0, 0, WIDTH, HEIGHT);
    if (art) { ctx.save(); ctx.globalAlpha = .32; cover(ctx, art); ctx.restore(); }
    ctx.fillStyle = "rgba(30,12,6,.65)"; ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.lineWidth = 1.5;
    rounded(ctx, 54, 48, 1292, 624, 28, "rgba(35,15,8,.78)", "rgba(255,203,119,.28)");
    ctx.strokeStyle = "rgba(255,203,119,.10)";
    for (let x = 82; x < 1340; x += 28) { ctx.beginPath(); ctx.moveTo(x, 48); ctx.lineTo(x - 220, 672); ctx.stroke(); }

    rounded(ctx, 82, 76, 1236, 80, 14, "#e0a84f");
    ctx.fillStyle = "#2b1408"; ctx.font = "900 52px serif"; ctx.fillText("WANTED", 112, 133);
    ctx.textAlign = "right"; ctx.font = "700 17px sans-serif"; ctx.fillText("DELTA SOCIAL BUREAU  /  CASE 404", 1286, 124); ctx.textAlign = "left";

    rounded(ctx, 82, 184, 405, 432, 22, "rgba(13,7,5,.58)", "rgba(255,206,128,.18)");
    drawTarget(ctx, 284, 356);
    ctx.fillStyle = "#d6a85f"; ctx.font = "700 14px sans-serif"; ctx.fillText("IDENTITY CONFIRMED", 122, 552);
    ctx.fillStyle = "#fff0cf"; fitText(ctx, target, 325, 34); ctx.fillText(target, 122, 590);

    ctx.fillStyle = "#d2a35d"; ctx.font = "700 15px sans-serif"; ctx.fillText("PRIMARY CHARGE", 548, 226);
    ctx.fillStyle = "#fff4d9"; fitText(ctx, reason.toUpperCase(), 705, 45, 750); ctx.fillText(reason.toUpperCase(), 548, 278);

    ctx.strokeStyle = "rgba(255,205,124,.18)"; ctx.beginPath(); ctx.moveTo(548, 316); ctx.lineTo(1260, 316); ctx.stroke();
    ctx.fillStyle = "#b8884e"; ctx.font = "700 15px sans-serif"; ctx.fillText("ACTIVE BOUNTY", 548, 376);
    const reward = Number(bounty).toLocaleString("en-US");
    ctx.fillStyle = "#ffd17f"; fitText(ctx, reward, 550, 106, 900); ctx.fillText(reward, 542, 480);
    const rewardWidth = ctx.measureText(reward).width;
    ctx.fillStyle = "#c99a57"; ctx.font = "700 24px sans-serif"; ctx.fillText("COINS", 562 + rewardWidth, 480);

    rounded(ctx, 548, 530, 712, 86, 16, "rgba(224,168,79,.10)", "rgba(255,205,124,.18)");
    ctx.fillStyle = "#efc278"; ctx.font = "700 18px sans-serif"; ctx.fillText("STATUS", 578, 565);
    ctx.fillStyle = "#fff0d0"; ctx.font = "600 24px sans-serif"; ctx.fillText("AT LARGE · APPROACH WITH SNACKS", 578, 596);

    return { content: { flags: 32768, components: [{ type: 17, components: [{ type: 12, items: [{ media: { url: "attachment://wanted-card.png" } }] }] }] }, file: { file: canvas.toBuffer("image/png"), name: "wanted-card.png" } };
}

module.exports = { wantedCanvas };
