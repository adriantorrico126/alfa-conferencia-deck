const plugins = [];
if (typeof RevealNotes !== "undefined") {
  plugins.push(RevealNotes);
}

const deck = new Reveal({
  hash: true,
  controls: false,
  progress: false,
  center: false,
  transition: "fade",
  backgroundTransition: "fade",
  width: 1366,
  height: 768,
  margin: 0.035,
  plugins,
});

deck.initialize();
window.AlfaDeck = deck;

const progressFill = document.getElementById("deckProgressFill");
const stageChip = document.getElementById("stageChip");
const clickCountdown = document.getElementById("clickCountdown");

const canvas = document.getElementById("field");
const ctx = canvas.getContext("2d");
let particles = [];

function resizeCanvas() {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = window.innerWidth * ratio;
  canvas.height = window.innerHeight * ratio;
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  particles = Array.from({ length: 158 }, (_, index) => ({
    x: Math.random() * window.innerWidth,
    y: Math.random() * window.innerHeight,
    vx: (Math.random() - 0.5) * 0.34,
    vy: (Math.random() - 0.5) * 0.34,
    r: index % 13 === 0 ? 2.8 : Math.random() * 1.25 + 0.45,
    hue: index % 4 === 0 ? "cyan" : "blue",
    phase: Math.random(),
    charge: index % 9 === 0 ? 1 : Math.random() * 0.65 + 0.35,
  }));
}

function particleColor(hue, alpha = 1) {
  if (hue === "blue") return `rgba(42, 132, 255, ${alpha})`;
  return `rgba(0, 216, 255, ${alpha})`;
}

function drawEnergyPacket(p, q, distance, time, alpha) {
  const speed = 0.00022 + (p.charge * 0.00016);
  const t = (time * speed + p.phase + q.phase * 0.35) % 1;
  const x = p.x + (q.x - p.x) * t;
  const y = p.y + (q.y - p.y) * t;
  const tx = p.x + (q.x - p.x) * Math.max(0, t - 0.12);
  const ty = p.y + (q.y - p.y) * Math.max(0, t - 0.12);
  const color = p.hue === "cyan" ? "0, 216, 255" : "42, 132, 255";
  const core = q.hue === "cyan" ? "0, 216, 255" : "42, 132, 255";

  ctx.strokeStyle = `rgba(${color}, ${Math.min(0.78, alpha * 3.2)})`;
  ctx.lineWidth = distance < 76 ? 2 : 1.35;
  ctx.beginPath();
  ctx.moveTo(tx, ty);
  ctx.lineTo(x, y);
  ctx.stroke();

  const glow = ctx.createRadialGradient(x, y, 0, x, y, 12);
  glow.addColorStop(0, `rgba(${core}, 0.9)`);
  glow.addColorStop(0.35, `rgba(${color}, 0.4)`);
  glow.addColorStop(1, `rgba(${color}, 0)`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, 12, 0, Math.PI * 2);
  ctx.fill();
}

function drawField(time = 0) {
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  ctx.lineWidth = 1;
  ctx.lineCap = "round";

  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  for (let i = 0; i < particles.length; i += 1) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    if (p.x < 0 || p.x > window.innerWidth) p.vx *= -1;
    if (p.y < 0 || p.y > window.innerHeight) p.vy *= -1;

    for (let j = i + 1; j < particles.length; j += 1) {
      const q = particles[j];
      const dx = p.x - q.x;
      const dy = p.y - q.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < 142) {
        const alpha = 0.2 * (1 - d / 142);
        ctx.strokeStyle = particleColor(p.hue === "cyan" ? q.hue : p.hue, alpha);
        ctx.lineWidth = d < 80 ? 1.15 : 0.75;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(q.x, q.y);
        ctx.stroke();

        if ((i + j) % 9 === 0 || (d < 72 && (i + j) % 5 === 0)) {
          drawEnergyPacket(p, q, d, time, alpha);
        }
      }
    }

    const pulse = 0.55 + Math.sin(time * 0.002 + p.phase * 8) * 0.25;
    ctx.beginPath();
    ctx.fillStyle = particleColor(p.hue, 0.56 + pulse * 0.32);
    ctx.arc(p.x, p.y, p.r + pulse * 0.55, 0, Math.PI * 2);
    ctx.fill();

    if (p.charge > 0.92) {
      ctx.beginPath();
      ctx.strokeStyle = particleColor(p.hue, 0.22);
      ctx.lineWidth = 1;
      ctx.arc(p.x, p.y, 9 + pulse * 6, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();

  requestAnimationFrame(drawField);
}

function isFragmentScoped(element) {
  return element.classList.contains("fragment") || Boolean(element.closest(".fragment"));
}

function visibleTargets(current, selector) {
  return Array.from(current.querySelectorAll(selector)).filter((element) => !isFragmentScoped(element));
}

function animateSlide(event) {
  const current = event.currentSlide || deck.getCurrentSlide();
  if (typeof gsap === "undefined") return;

  gsap.killTweensOf(current.querySelectorAll("*"));

  gsap.fromTo(
    visibleTargets(current, "h1, h2, .kicker"),
    { y: 32, opacity: 0, filter: "blur(12px)" },
    { y: 0, opacity: 1, filter: "blur(0px)", duration: 0.85, ease: "power3.out", stagger: 0.07 },
  );
}

function updateStageProgress() {
  const indices = deck.getIndices();
  const slides = Array.from(document.querySelectorAll(".slides section"));
  const total = slides.length || 8;
  const current = Math.min(indices.h || 0, total - 1);
  const progress = ((current + 1) / total) * 100;
  const stage = current >= 4 ? "IA" : "BI";
  const stageIndex = current >= 4 ? current - 3 : current + 1;

  document.documentElement.style.setProperty("--deck-progress", `${progress}%`);
  document.body.dataset.stage = stage.toLowerCase();

  if (progressFill) {
    progressFill.style.width = `${progress}%`;
  }

  if (stageChip) {
    stageChip.textContent = `${stage} / ${String(stageIndex).padStart(2, "0")}`;
  }
}

function updateClickCountdown() {
  const current = deck.getCurrentSlide();
  if (!current || !clickCountdown) return;

  const fragments = Array.from(current.querySelectorAll(".fragment"));
  const hidden = fragments.filter((fragment) => !fragment.classList.contains("visible")).length;
  const total = fragments.length || 1;
  const ratio = Math.round((hidden / total) * 100);
  const value = clickCountdown.querySelector("strong");

  clickCountdown.style.setProperty("--click-ratio", `${ratio}%`);
  clickCountdown.dataset.remaining = String(hidden);

  if (value) {
    value.textContent = String(hidden);
  }
}

window.AlfaUpdateClickCountdown = updateClickCountdown;

function animateFragment(event) {
  const fragment = event.fragment;
  if (!fragment || typeof gsap === "undefined") return;

  gsap.fromTo(
    fragment,
    { opacity: 0, filter: "blur(12px)" },
    { opacity: 1, filter: "blur(0px)", duration: 0.62, ease: "power2.out" },
  );

  const detailTargets = fragment.querySelectorAll(
    ".radar span, .market-scan i, .market-scan span, .core-stack span, .architecture-head, .arch-node, .arch-path, .architecture-metrics span, .neural-mesh i, .geo-lenses span, .timeline-chips span, .data-pipeline span, .pipeline-step, .pipeline-lane > i, .pipeline-readout, .signal-tags span, .waterfall-head, .wf-col, .bar-item, .scatter-stage i, .line-panel .line, .chart-nodes circle, .forecast-readout, .command-panel, .command-flow, .command-orbit",
  );
  if (detailTargets.length) {
    gsap.fromTo(
      detailTargets,
      { opacity: 0, y: 16, filter: "blur(8px)" },
      { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.62, ease: "power2.out", stagger: 0.045 },
    );
  }

  const pulses = fragment.querySelectorAll(".pulse");
  if (pulses.length) {
    gsap.to(pulses, {
      scale: 1.45,
      opacity: 0.2,
      duration: 1.8,
      repeat: -1,
      yoyo: true,
      stagger: 0.35,
      ease: "sine.inOut",
    });
  }
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();
drawField();

deck.on("ready", (event) => {
  updateStageProgress();
  updateClickCountdown();
  animateSlide(event);
});
deck.on("slidechanged", (event) => {
  updateStageProgress();
  updateClickCountdown();
  animateSlide(event);
});
deck.on("fragmentshown", (event) => {
  updateClickCountdown();
  animateFragment(event);
});
deck.on("fragmenthidden", updateClickCountdown);
