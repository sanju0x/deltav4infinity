"use strict";

const { createCanvas } = require("@napi-rs/canvas");

const WIDTH = 1400;
const HEIGHT = 720;

function fitText(ctx, text, maxWidth, startSize, weight = 600) { let size = startSize; do { ctx.font = `${weight} ${size}px sans-serif`; size -= 2; } while (size > 18 && ctx.measureText(text).width > maxWidth); }
function rounded(ctx, x, y, w, h, r, fill, stroke) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); } }

function drawNoise(ctx) {
    ctx.save();
    for (let i = 0; i < 90; i++) {
        const x = (i * 197) % WIDTH;
        const y = (i * 83) % HEIGHT;
        const radius = 1 + (i % 3);
        ctx.fillStyle = `rgba(255, ${90 + i % 90}, ${160 + i % 70}, ${.025 + (i % 4) * .012})`;
        ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
}

async function rizzCanvas(target, score, line) {
    const canvas = createCanvas(WIDTH, HEIGHT);
    const ctx = canvas.getContext("2d");

    const background = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
    background.addColorStop(0, "#160712");
    background.addColorStop(.52, "#351023");
    background.addColorStop(1, "#150a1d");
    ctx.fillStyle = background; ctx.fillRect(0, 0, WIDTH, HEIGHT);
    drawNoise(ctx);

    const glow = ctx.createRadialGradient(1060, 330, 40, 1060, 330, 430);
    glow.addColorStop(0, "rgba(255, 71, 148, .24)");
    glow.addColorStop(.5, "rgba(255, 71, 148, .06)");
    glow.addColorStop(1, "rgba(255, 71, 148, 0)");
    ctx.fillStyle = glow; ctx.fillRect(620, 0, 780, HEIGHT);

    ctx.lineWidth = 1.5;
    rounded(ctx, 54, 48, 1292, 624, 34, "rgba(26,8,21,.66)", "rgba(255,143,190,.21)");
    ctx.fillStyle = "#ff5b9e"; ctx.fillRect(54, 48, 8, 624);

    ctx.fillStyle = "#ff83b6"; ctx.font = "700 17px sans-serif";
    ctx.fillText("DELTA SOCIAL LAB  /  CHARISMA SIGNAL", 108, 112);
    ctx.fillStyle = "#fff7fb"; ctx.font = "800 76px sans-serif"; ctx.fillText("RIZZ", 104, 210);
    const rizzWidth = ctx.measureText("RIZZ").width;
    ctx.fillStyle = "rgba(255,231,243,.54)"; ctx.font = "300 76px sans-serif"; ctx.fillText("REPORT", 104 + rizzWidth + 22, 210);

    rounded(ctx, 108, 250, 500, 76, 18, "rgba(255,112,173,.075)", "rgba(255,139,190,.15)");
    ctx.fillStyle = "#a78596"; ctx.font = "700 15px sans-serif"; ctx.fillText("SUBJECT", 136, 280);
    ctx.fillStyle = "#fff5fa"; fitText(ctx, target, 440, 28); ctx.fillText(target, 136, 311);

    ctx.fillStyle = "#9c7e8e"; ctx.font = "700 15px sans-serif"; ctx.fillText("CLASSIFICATION", 108, 405);
    ctx.fillStyle = "#ffffff"; fitText(ctx, line, 490, 42, 650); ctx.fillText(line, 108, 454);
    ctx.fillStyle = "#a88a99"; ctx.font = "24px sans-serif"; ctx.fillText("Confidence · timing · delivery", 108, 498);

    const cx = 1058, cy = 350;
    ctx.strokeStyle = "rgba(255,255,255,.07)"; ctx.lineWidth = 2;
    for (let radius = 125; radius <= 260; radius += 45) { ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillStyle = "rgba(255,91,158,.08)"; ctx.beginPath(); ctx.arc(cx, cy, 184, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.12)"; ctx.lineWidth = 26; ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(cx, cy, 150, -Math.PI * .75, Math.PI * .75); ctx.stroke();
    ctx.strokeStyle = "#ff5b9e"; ctx.shadowColor = "#ff4b98"; ctx.shadowBlur = 26;
    ctx.beginPath(); ctx.arc(cx, cy, 150, -Math.PI * .75, -Math.PI * .75 + Math.PI * 1.5 * score / 100); ctx.stroke(); ctx.shadowBlur = 0;
    ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.font = "800 104px sans-serif"; ctx.fillText(`${score}%`, cx, cy + 34);
    ctx.fillStyle = "#ff8cbc"; ctx.font = "700 16px sans-serif"; ctx.fillText("CHARISMA INDEX", cx, cy + 83);
    ctx.textAlign = "left";

    const segmentWidth = 43, gap = 8, y = 582;
    for (let i = 0; i < 10; i++) {
        const active = score >= (i + 1) * 10;
        rounded(ctx, 108 + i * (segmentWidth + gap), y, segmentWidth, 36, 8, active ? "#ff5b9e" : "rgba(255,255,255,.07)");
    }
    ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.font = "700 13px sans-serif"; ctx.fillText("SIGNAL STRENGTH", 108, 650);

    return { content: { flags: 32768, components: [{ type: 17, components: [{ type: 12, items: [{ media: { url: "attachment://rizz-card.png" } }] }] }] }, file: { file: canvas.toBuffer("image/png"), name: "rizz-card.png" } };
}

module.exports = { rizzCanvas };
