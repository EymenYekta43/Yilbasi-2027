
/* =========================================
   EYEM HOLDING
   YILBAŞI 2027 CANLI YAYIN MERKEZİ
   ========================================= */

/* ---------- KANAL LİSTESİ ---------- */

/*
  youtubeId alanına ilgili YouTube canlı yayın
  videosunun ID'sini yaz.

  Örnek:
  https://www.youtube.com/watch?v=ABC123XYZ
  youtubeId: "ABC123XYZ"

  Boş bırakılırsa kanal için bağlantı bekleyen
  bir yayın ekranı gösterilir.
*/


const channels = [
  {
    id: "atv",
    name: "ATV",
    icon: "📺",
    liveUrl: "https://www.atv.com.tr/canli-yayin",
    color: "#e74d59"
  },
  {
    id: "tv8",
    name: "TV8",
    icon: "🎬",
    liveUrl: "https://www.tv8.com.tr/canli-yayin",
    color: "#e5b74c"
  },
  {
    id: "kanald",
    name: "KANAL D",
    icon: "🔵",
    liveUrl: "https://www.kanald.com.tr/canli-yayin",
    color: "#54a8ff"
  },
  {
    id: "showtv",
    name: "SHOW TV",
    icon: "🎭",
    liveUrl: "https://www.showtv.com.tr/canli-yayin",
    color: "#e74d59"
  }
];

/* ---------- DOM ---------- */

const grid = document.getElementById("channelGrid");
const snowCanvas = document.getElementById("snowCanvas");
const snowCtx = snowCanvas.getContext("2d");

const mainTitle = document.getElementById("mainTitle");
const heroDescription = document.getElementById("heroDescription");
const countdownLabel = document.getElementById("countdownLabel");
const countdownFooter = document.getElementById("countdownFooter");

const celebrationOverlay = document.getElementById("celebrationOverlay");

const snowStorageKey = "eyem2027_snow";
const orderStorageKey = "eyem2027_channel_order";

/* ---------- DURUM ---------- */

let focusedChannel = null;
let soundEnabled = false;
let audioContext = null;
let simulatedMode = false;
let simulatedStart = 0;
let celebrationPlayed = false;
let celebrationTimer = null;
let snowMode = localStorage.getItem(snowStorageKey) || "normal";

let channelOrder = loadChannelOrder();

/* ---------- KANAL SIRASI ---------- */

function loadChannelOrder() {
  try {
    const saved = JSON.parse(localStorage.getItem(orderStorageKey));

    if (Array.isArray(saved)) {
      const validIds = saved.filter(id =>
        channels.some(channel => channel.id === id)
      );

      const missingIds = channels
        .filter(channel => !validIds.includes(channel.id))
        .map(channel => channel.id);

      return [...validIds, ...missingIds];
    }
  } catch (error) {
    console.warn("Kanal sırası okunamadı:", error);
  }

  return channels.map(channel => channel.id);
}

function saveChannelOrder() {
  localStorage.setItem(orderStorageKey, JSON.stringify(channelOrder));
}

function getOrderedChannels() {
  return channelOrder
    .map(id => channels.find(channel => channel.id === id))
    .filter(Boolean);
}

/* ---------- KANAL OLUŞTURMA ---------- */

function createChannelCard(channel, index) {
  const card = document.createElement("article");

  card.className = "channel-card";
  card.dataset.id = channel.id;
  card.tabIndex = 0;
  card.setAttribute("role", "group");
  card.setAttribute("aria-label", channel.name + " yayın kartı");


const videoArea = document.createElement("div");
videoArea.className = "video-container";

const placeholder = document.createElement("div");
placeholder.className = "video-placeholder";

placeholder.innerHTML = `
  <span>${channel.icon}</span>
  <strong>${channel.name} RESMÎ CANLI YAYIN</strong>
  <small>Resmî yayın sayfasını açarak kanalı izleyebilirsin.</small>
  <a class="official-live-link"
     href="${channel.liveUrl}"
     target="_blank"
     rel="noopener noreferrer">
     ▶ CANLI YAYINI AÇ
  </a>
`;

videoArea.appendChild(placeholder);

  }

  const info = document.createElement("div");
  info.className = "channel-info";

  info.innerHTML = `
    <div class="channel-topline">
      <span class="channel-name">${channel.name}</span>
      <span class="channel-live">● CANLI</span>
    </div>

    <div class="channel-controls">
      <button class="sound-control" data-action="sound"
        aria-label="${channel.name} sesini aç veya kapat">
        ♫ Sessiz
      </button>

      <button data-action="focus"
        aria-label="${channel.name} kanalını odakla">
        ⛶ Odakla
      </button>

      <button data-action="left"
        aria-label="${channel.name} kanalını sola taşı">
        ◀
      </button>

      <button data-action="right"
        aria-label="${channel.name} kanalını sağa taşı">
        ▶
      </button>
    </div>
  `;

  card.appendChild(videoArea);
  card.appendChild(info);

  // Sürükle bırak
  card.draggable = true;

  card.addEventListener("dragstart", event => {
    card.classList.add("dragging");
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", channel.id);
  });

  card.addEventListener("dragend", () => {
    card.classList.remove("dragging");

    document.querySelectorAll(".channel-card").forEach(item => {
      item.classList.remove("drag-over");
    });
  });

  card.addEventListener("dragover", event => {
    event.preventDefault();
    card.classList.add("drag-over");
  });

  card.addEventListener("dragleave", () => {
    card.classList.remove("drag-over");
  });

  card.addEventListener("drop", event => {
    event.preventDefault();
    card.classList.remove("drag-over");

    const draggedId = event.dataTransfer.getData("text/plain");

    if (draggedId && draggedId !== channel.id) {
      moveChannel(draggedId, channel.id);
    }
  });

  // Çift tıklama ile odak
  card.addEventListener("dblclick", event => {
    if (event.target.closest("button")) return;
    toggleFocus(channel.id);
  });

  // Klavye / TV kumandası
  card.addEventListener("keydown", event => {
    if (event.target !== card) return;

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      toggleFocus(channel.id);
    }

    if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      moveChannelBy(channel.id, -1);
    }

    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      moveChannelBy(channel.id, 1);
    }
  });

  // Buton işlemleri
  info.querySelectorAll("button").forEach(button => {
    button.addEventListener("click", () => {
      const action = button.dataset.action;

      if (action === "sound") {
        toggleChannelSound(channel.id, button);
      }

      if (action === "focus") {
        toggleFocus(channel.id);
      }

      if (action === "left") {
        moveChannelBy(channel.id, -1);
      }

      if (action === "right") {
        moveChannelBy(channel.id, 1);
      }
    });
  });

  return card;
}

function renderChannels() {
  const ordered = getOrderedChannels();

  grid.innerHTML = "";

  ordered.forEach((channel, index) => {
    grid.appendChild(createChannelCard(channel, index));
  });

  document.getElementById("channelCount").textContent =
    ordered.length + " KANAL";
}

renderChannels();

/* ---------- AKICI KANAL SIRALAMA ---------- */

function animateGridChange(update) {
  const cards = [...grid.querySelectorAll(".channel-card")];

  const firstPositions = new Map();

  cards.forEach(card => {
    firstPositions.set(
      card.dataset.id,
      card.getBoundingClientRect()
    );
  });

  update();

  const newCards = [...grid.querySelectorAll(".channel-card")];

  newCards.forEach(card => {
    const first = firstPositions.get(card.dataset.id);

    if (!first) return;

    const last = card.getBoundingClientRect();

    const dx = first.left - last.left;
    const dy = first.top - last.top;

    if (dx || dy) {
      card.animate(
        [
          { transform: `translate(${dx}px, ${dy}px)` },
          { transform: "translate(0, 0)" }
        ],
        {
          duration: 380,
          easing: "cubic-bezier(.2,.8,.2,1)"
        }
      );
    }
  });
}

function moveChannel(draggedId, targetId) {
  const from = channelOrder.indexOf(draggedId);
  const to = channelOrder.indexOf(targetId);

  if (from < 0 || to < 0) return;

  animateGridChange(() => {
    const [item] = channelOrder.splice(from, 1);
    channelOrder.splice(to, 0, item);

    saveChannelOrder();
    renderChannels();
  });
}

function moveChannelBy(id, direction) {
  const index = channelOrder.indexOf(id);
  const target = index + direction;

  if (target < 0 || target >= channelOrder.length) return;

  animateGridChange(() => {
    const [item] = channelOrder.splice(index, 1);
    channelOrder.splice(target, 0, item);

    saveChannelOrder();
    renderChannels();
  });

  requestAnimationFrame(() => {
    const card = grid.querySelector(`[data-id="${id}"]`);
    card?.focus();
  });
}

/* ---------- KANAL SES KONTROLÜ ---------- */

function sendYouTubeCommand(iframe, command) {
  if (!iframe || !iframe.contentWindow) return;

  iframe.contentWindow.postMessage(
    JSON.stringify({
      event: "command",
      func: command,
      args: []
    }),
    "https://www.youtube.com"
  );
}

function toggleChannelSound(id, button) {
  const card = grid.querySelector(`[data-id="${id}"]`);

  if (!card) return;

  const iframe = card.querySelector("iframe");

  if (!iframe) {
    alert("Bu kanal için henüz YouTube yayın bağlantısı eklenmedi.");
    return;
  }

  const willEnable = !button.classList.contains("active");

  // Diğer tüm kanalları sessize al
  document.querySelectorAll(".channel-card").forEach(otherCard => {
    const otherIframe = otherCard.querySelector("iframe");
    const otherButton = otherCard.querySelector(".sound-control");

    if (otherIframe) {
      sendYouTubeCommand(otherIframe, "mute");
    }

    if (otherButton) {
      otherButton.classList.remove("active");
      otherButton.textContent = "♫ Sessiz";
    }
  });

  if (willEnable) {
    sendYouTubeCommand(iframe, "unMute");

    button.classList.add("active");
    button.textContent = "♫ Ses Açık";
  }

  // YouTube oynatma ve ses politikaları tarayıcıya bağlıdır.
}

/* ---------- ODAK / TAM EKRAN ---------- */

function toggleFocus(id) {
  const card = grid.querySelector(`[data-id="${id}"]`);

  if (!card) return;

  if (focusedChannel === id) {
    closeFocus();
    return;
  }

  closeFocus();

  focusedChannel = id;
  card.classList.add("focused");

  const focusButton = card.querySelector('[data-action="focus"]');

  if (focusButton) {
    focusButton.textContent = "✕ Kapat";
  }

  document.body.style.overflow = "hidden";
}

function closeFocus() {
  if (!focusedChannel) return;

  const card = grid.querySelector(`[data-id="${focusedChannel}"]`);

  if (card) {
    card.classList.remove("focused");

    const button = card.querySelector('[data-action="focus"]');

    if (button) {
      button.textContent = "⛶ Odakla";
    }
  }

  focusedChannel = null;
  document.body.style.overflow = "";
}

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeFocus();
    closeCelebration();
  }
});

/* ---------- CANLI SAAT ---------- */

function updateClock() {
  const now = new Date();

  document.getElementById("currentClock").textContent =
    now.toLocaleTimeString("tr-TR", {
      hour12: false
    });
}

/* ---------- GERİ SAYIM / İLERİ SAYIM ---------- */

// Türkiye'de yerel saat 00:00:00
// Ay numarası 0'dan başladığı için 0 = Ocak.
const newYearTarget = new Date(2027, 0, 1, 0, 0, 0).getTime();

const pad = number => String(number).padStart(2, "0");

function setCountdown(days, hours, minutes, seconds) {
  document.getElementById("days").textContent = pad(days);
  document.getElementById("hours").textContent = pad(hours);
  document.getElementById("minutes").textContent = pad(minutes);
  document.getElementById("seconds").textContent = pad(seconds);
}

function startNewYearMode(elapsedSeconds = 0) {
  if (!document.body.classList.contains("new-year")) {
    document.body.classList.add("new-year");

    mainTitle.innerHTML = "Mutlu Yıllar<br><span>2027!</span>";

    heroDescription.textContent =
      "Yeni yıl başladı! Tüm güzellikler seninle olsun.";

    countdownLabel.textContent = "2027'DE GEÇEN SÜRE";
    countdownFooter.textContent = "MUTLU YILLAR • 2027";
  }

  const days = Math.floor(elapsedSeconds / 86400);
  const hours = Math.floor((elapsedSeconds % 86400) / 3600);
  const minutes = Math.floor((elapsedSeconds % 3600) / 60);
  const seconds = elapsedSeconds % 60;

  setCountdown(days, hours, minutes, seconds);
}

function updateCountdown() {
  if (simulatedMode) {
    const elapsed = Math.max(
      0,
      Math.floor((Date.now() - simulatedStart) / 1000)
    );

    startNewYearMode(elapsed);
    return;
  }

  const now = Date.now();
  const remaining = newYearTarget - now;

  if (remaining <= 0) {
    const elapsed = Math.floor((now - newYearTarget) / 1000);

    startNewYearMode(elapsed);

    if (!celebrationPlayed) {
      celebrationPlayed = true;
      launchCelebration();
    }

    return;
  }

  const totalSeconds = Math.floor(remaining / 1000);

  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  setCountdown(days, hours, minutes, seconds);
}

setInterval(() => {
  updateClock();
  updateCountdown();
}, 250);

updateClock();
updateCountdown();

/* ---------- SES ETKİNLEŞTİRME ---------- */

async function enableSound() {
  try {
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) {
      alert("Tarayıcınız Web Audio API desteklemiyor.");
      return;
    }

    if (!audioContext) {
      audioContext = new AudioContextClass();
    }

    if (audioContext.state === "suspended") {
      await audioContext.resume();
    }

    soundEnabled = true;

    const button = document.getElementById("soundPermission");

    button.innerHTML = "✓ Ses Etkin";

    button.style.borderColor = "#f5c76b";

    // İzin kontrolü için kısa test sesi
    playTone(660, 0.12, 0.12);

  } catch (error) {
    console.error("Ses etkinleştirilemedi:", error);
    alert("Ses açılamadı. Tarayıcı ses izinlerini kontrol et.");
  }
}

function playTone(frequency, duration, volume = 0.15) {
  if (!soundEnabled || !audioContext) return;

  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();

  oscillator.type = "sine";
  oscillator.frequency.value = frequency;

  gain.gain.setValueAtTime(volume, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(
    0.001,
    audioContext.currentTime + duration
  );

  oscillator.connect(gain);
  gain.connect(audioContext.destination);

  oscillator.start();
  oscillator.stop(audioContext.currentTime + duration);
}

function playCelebrationSound() {
  if (!soundEnabled) return;

  const notes = [523, 659, 784, 1047, 784, 1047];

  notes.forEach((frequency, index) => {
    setTimeout(() => {
      playTone(frequency, 0.4, 0.18);
    }, index * 180);
  });
}

document.getElementById("soundPermission")
  .addEventListener("click", enableSound);

/* ---------- KONFETİ ---------- */

function launchConfetti() {
  if (typeof confetti !== "function") return;

  const endTime = Date.now() + 6000;

  const colors = [
    "#f5c76b",
    "#e74d59",
    "#ffffff",
    "#5ec29b",
    "#6ba4ff"
  ];

  function burst() {
    if (Date.now() > endTime) return;

    confetti({
      particleCount: 100,
      spread: 110,
      startVelocity: 45,
      gravity: 0.9,
      ticks: 180,
      origin: {
        x: Math.random(),
        y: Math.random() * 0.35
      },
      colors
    });

    setTimeout(burst, 650);
  }

  burst();

  // İlk anda iki büyük kutlama patlaması
  confetti({
    particleCount: 180,
    spread: 150,
    origin: { y: 0.6 },
    colors
  });
}

/* ---------- KUTLAMA ---------- */

function launchCelebration() {
  launchConfetti();
  playCelebrationSound();

  celebrationOverlay.classList.add("show");

  clearTimeout(celebrationTimer);

  celebrationTimer = setTimeout(() => {
    closeCelebration();
  }, 9000);
}

function closeCelebration() {
  celebrationOverlay.classList.remove("show");
}

document.getElementById("closeCelebration")
  .addEventListener("click", closeCelebration);

/* ---------- YILBAŞI SİMÜLASYONU ---------- */

document.getElementById("simulateButton")
  .addEventListener("click", () => {

    simulatedMode = true;
    simulatedStart = Date.now();
    celebrationPlayed = true;

    updateCountdown();
    launchCelebration();
  });

/* ---------- GERÇEK SAYIMA DÖN ---------- */

document.getElementById("resetButton")
  .addEventListener("click", () => {

    simulatedMode = false;
    celebrationPlayed = false;

    closeCelebration();

    if (Date.now() < newYearTarget) {
      document.body.classList.remove("new-year");

      mainTitle.innerHTML = "2027'ye<br><span>Hoş Geldin!</span>";

      heroDescription.textContent =
        "Yeni umutlar, yeni başlangıçlar ve unutulmaz bir gece.";

      countdownLabel.textContent = "YENİ YILA KALAN SÜRE";

      countdownFooter.textContent =
        "2027 • YENİ BİR BAŞLANGIÇ";
    }

    updateCountdown();
  });

/* ---------- KAR YAĞIŞI ---------- */

let snowflakes = [];
let snowAnimationId = null;

function resizeSnowCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  snowCanvas.width = window.innerWidth * dpr;
  snowCanvas.height = window.innerHeight * dpr;

  snowCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

  initializeSnow();
}

function initializeSnow() {
  const count =
    snowMode === "off" ? 0 :
    snowMode === "normal" ? 65 : 170;

  snowflakes = Array.from({ length: count }, () => ({
    x: Math.random() * window.innerWidth,
    y: Math.random() * window.innerHeight,
    radius: Math.random() * 2.4 + 0.7,
    speed: Math.random() * 1.1 + 0.4,
    drift: Math.random() * 0.7 - 0.35,
    opacity: Math.random() * 0.55 + 0.25
  }));
}

function animateSnow() {
  snowCtx.clearRect(
    0,
    0,
    window.innerWidth,
    window.innerHeight
  );

  if (snowMode !== "off") {
    snowflakes.forEach(flake => {
      snowCtx.beginPath();

      snowCtx.arc(
        flake.x,
        flake.y,
        flake.radius,
        0,
        Math.PI * 2
      );

      snowCtx.fillStyle =
        `rgba(255,255,255,${flake.opacity})`;

      snowCtx.fill();

      flake.y += flake.speed;
      flake.x += flake.drift;

      if (flake.y > window.innerHeight + 5) {
        flake.y = -5;
        flake.x = Math.random() * window.innerWidth;
      }

      if (flake.x > window.innerWidth) flake.x = 0;
      if (flake.x < 0) flake.x = window.innerWidth;
    });
  }

  snowAnimationId = requestAnimationFrame(animateSnow);
}

function setSnowMode(mode) {
  snowMode = mode;

  localStorage.setItem(snowStorageKey, mode);

  document.querySelectorAll(".snow-option").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.snow === mode
    );
  });

  initializeSnow();
}

document.querySelectorAll(".snow-option").forEach(button => {
  button.addEventListener("click", () => {
    setSnowMode(button.dataset.snow);
  });
});

setSnowMode(
  ["off", "normal", "heavy"].includes(snowMode)
    ? snowMode
    : "normal"
);

resizeSnowCanvas();
animateSnow();

window.addEventListener("resize", resizeSnowCanvas);

/* ---------- SAYFA GÖRÜNÜRLÜĞÜ ---------- */

// Sekme arka plandayken animasyon yükünü azalt.
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    if (snowAnimationId) {
      cancelAnimationFrame(snowAnimationId);
      snowAnimationId = null;
    }
  } else if (!snowAnimationId) {
    animateSnow();
  }
});

/* ---------- BAŞLANGIÇ ---------- */

console.log(
  "%c EYEM HOLDING | NEW YEAR 2027 ",
  "background:#f5c76b;color:#080b18;font-size:16px;font-weight:bold;padding:8px;"
);

console.log("Yılbaşı merkezi başarıyla başlatıldı.");
