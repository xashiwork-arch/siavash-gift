import { ALBUMS as DEFAULT_ALBUMS, DEFAULT_BIRTHDAY_CONFIG } from "./data/albums.js";

const STORAGE_ALBUMS_KEY = "siavash_birthday_albums_v6";
const STORAGE_BIRTHDAY_KEY = "siavash_birthday_config_v2";

// ---------- State ----------
const state = {
  albums: loadAlbums(),
  birthday: loadBirthdayConfig(),
  queue: [],
  queueIndex: 0,
  shuffle: true,
  repeatMode: "all", // 'all' | 'one' | 'off'
  activeAlbumFilter: null, // null = all albums
  expandedAlbums: new Set(["hekayat", "neghab", "gheseye-gol-o-tagarg"]),
  isPlaying: false,
  sourceType: "youtube", // 'audio' | 'youtube'
  audioEl: new Audio(),
  ytReady: false,
  ytPlayer: null,
  pendingVideoId: null,
  parsedLyrics: [],
  isSyncedLyrics: false,
  activeLyricIndex: -1,
  userScrolling: false,
  userScrollTimer: null,
  lyricFontSize: 1.32,
  syncTimer: null,
  isSeeking: false,
  tapSync: {
    active: false,
    lines: [],
    index: 0,
    stamped: [],
  },
  editingTrackId: null,
};

// ---------- DOM Elements ----------
const el = {
  orb1: document.getElementById("orb1"),
  orb2: document.getElementById("orb2"),
  toast: document.getElementById("toast"),
  recipientName: document.getElementById("recipientName"),
  birthdayHeadline: document.getElementById("birthdayHeadline"),
  birthdaySubtext: document.getElementById("birthdaySubtext"),
  celebrateBtn: document.getElementById("celebrateBtn"),
  openLibraryDrawerBtn: document.getElementById("openLibraryDrawerBtn"),
  libraryDrawer: document.getElementById("libraryDrawer"),
  shuffleAllHeaderBtn: document.getElementById("shuffleAllHeaderBtn"),
  openStudioBtn: document.getElementById("openStudioBtn"),
  openBirthdayModalBtn: document.getElementById("openBirthdayModalBtn"),

  vinylGlow: document.getElementById("vinylGlow"),
  vinylDisc: document.getElementById("vinylDisc"),
  playingBadge: document.getElementById("playingBadge"),
  trackTitle: document.getElementById("trackTitle"),
  trackAlbum: document.getElementById("trackAlbum"),
  youtubeWrapper: document.getElementById("youtubeWrapper"),

  currentTime: document.getElementById("currentTime"),
  totalTime: document.getElementById("totalTime"),
  seekSlider: document.getElementById("seekSlider"),
  shuffleBtn: document.getElementById("shuffleBtn"),
  prevBtn: document.getElementById("prevBtn"),
  playPauseBtn: document.getElementById("playPauseBtn"),
  stopBtn: document.getElementById("stopBtn"),
  playIcon: document.getElementById("playIcon"),
  pauseIcon: document.getElementById("pauseIcon"),
  nextBtn: document.getElementById("nextBtn"),
  repeatBtn: document.getElementById("repeatBtn"),
  repeatOneBadge: document.getElementById("repeatOneBadge"),
  volumeSlider: document.getElementById("volumeSlider"),
  volumeValue: document.getElementById("volumeValue"),

  albumCount: document.getElementById("albumCount"),
  queueCount: document.getElementById("queueCount"),
  searchInput: document.getElementById("searchInput"),
  albumsList: document.getElementById("albumsList"),
  queueList: document.getElementById("queueList"),
  queueModeLabel: document.getElementById("queueModeLabel"),
  reshuffleBtn: document.getElementById("reshuffleBtn"),

  syncStatusBadge: document.getElementById("syncStatusBadge"),
  lyricsTrackHeading: document.getElementById("lyricsTrackHeading"),
  lyricsContainer: document.getElementById("lyricsContainer"),
  fontMinusBtn: document.getElementById("fontMinusBtn"),
  fontPlusBtn: document.getElementById("fontPlusBtn"),
  syncCurrentBtn: document.getElementById("syncCurrentBtn"),

  birthdayModal: document.getElementById("birthdayModal"),
  inputRecipientName: document.getElementById("inputRecipientName"),
  inputHeadline: document.getElementById("inputHeadline"),
  inputSubtext: document.getElementById("inputSubtext"),
  saveBirthdayBtn: document.getElementById("saveBirthdayBtn"),

  studioModal: document.getElementById("studioModal"),
  studioTrackSelect: document.getElementById("studioTrackSelect"),
  newTrackModeBtn: document.getElementById("newTrackModeBtn"),
  studioAlbumSelect: document.getElementById("studioAlbumSelect"),
  studioTitleInput: document.getElementById("studioTitleInput"),
  studioPoetInput: document.getElementById("studioPoetInput"),
  studioYoutubeInput: document.getElementById("studioYoutubeInput"),
  studioLyricsInput: document.getElementById("studioLyricsInput"),
  startTapSyncBtn: document.getElementById("startTapSyncBtn"),
  tapSyncPanel: document.getElementById("tapSyncPanel"),
  tapSyncPreviewLine: document.getElementById("tapSyncPreviewLine"),
  tapStampBtn: document.getElementById("tapStampBtn"),
  stopTapSyncBtn: document.getElementById("stopTapSyncBtn"),
  exportDataBtn: document.getElementById("exportDataBtn"),
  importDataInput: document.getElementById("importDataInput"),
  resetDataBtn: document.getElementById("resetDataBtn"),
  saveStudioTrackBtn: document.getElementById("saveStudioTrackBtn"),

  confettiCanvas: document.getElementById("confettiCanvas"),
};

// ---------- Persistence ----------
function loadAlbums() {
  try {
    const raw = localStorage.getItem(STORAGE_ALBUMS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.warn("Failed to load albums from storage", e);
  }
  return structuredClone(DEFAULT_ALBUMS);
}

function saveAlbums() {
  localStorage.setItem(STORAGE_ALBUMS_KEY, JSON.stringify(state.albums));
}

function loadBirthdayConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_BIRTHDAY_KEY);
    if (raw) return { ...DEFAULT_BIRTHDAY_CONFIG, ...JSON.parse(raw) };
  } catch (e) {
    console.warn("Failed to load birthday config", e);
  }
  return { ...DEFAULT_BIRTHDAY_CONFIG };
}

function saveBirthdayConfig() {
  localStorage.setItem(STORAGE_BIRTHDAY_KEY, JSON.stringify(state.birthday));
}

// ---------- Helpers ----------
function showToast(message) {
  el.toast.textContent = message;
  el.toast.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => el.toast.classList.remove("show"), 3000);
}

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "00:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function formatLrcTimestamp(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const cs = Math.floor((sec % 1) * 100);
  return `[${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}]`;
}

function extractYoutubeId(input) {
  if (!input) return "";
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed);
    if (url.hostname.includes("youtu.be")) {
      return url.pathname.replace("/", "").slice(0, 11);
    }
    if (url.searchParams.has("v")) {
      return url.searchParams.get("v").slice(0, 11);
    }
    const match = url.pathname.match(/\/(embed|shorts|v)\/([a-zA-Z0-9_-]{11})/);
    if (match) return match[2];
  } catch {
    const regex = trimmed.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([a-zA-Z0-9_-]{11})/);
    if (regex) return regex[1];
  }
  return "";
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getPlayableSource(track) {
  if (!track) return null;
  if (track.audioUrl) return { type: "audio", src: track.audioUrl };
  if (track.youtubeId) return { type: "youtube", src: track.youtubeId };
  return null;
}

function getAllTracksFlattened() {
  const items = [];
  for (const album of state.albums) {
    for (const track of album.tracks) {
      items.push({ ...track, albumId: album.id, albumTitle: album.title, albumYear: album.year, accent: album.accent, accentSecondary: album.accentSecondary, coverGradient: album.coverGradient });
    }
  }
  return items;
}

function getCurrentTrack() {
  return state.queue[state.queueIndex] || null;
}

// ---------- Queue Management ----------
function buildQueue({ albumId = null, preferPlayable = true, startTrackId = null } = {}) {
  state.activeAlbumFilter = albumId;
  let tracks = getAllTracksFlattened();
  if (albumId) {
    tracks = tracks.filter((t) => t.albumId === albumId);
  }
  if (preferPlayable) {
    const playable = tracks.filter((t) => Boolean(getPlayableSource(t)));
    if (playable.length > 0) tracks = playable;
  }
  state.queue = state.shuffle ? shuffleArray(tracks) : tracks;

  if (startTrackId) {
    const idx = state.queue.findIndex((t) => t.id === startTrackId);
    if (idx > 0) {
      const [picked] = state.queue.splice(idx, 1);
      state.queue.unshift(picked);
    }
  }
  state.queueIndex = 0;
  updateQueueModeLabel();
  renderQueue();
}

function updateQueueModeLabel() {
  const album = state.albums.find((a) => a.id === state.activeAlbumFilter);
  const scope = album ? `آلبوم «${album.title}»` : "کل آلبوم‌ها";
  const order = state.shuffle ? "تصادفی" : "ترتیبی";
  el.queueModeLabel.textContent = `حالت: پخش ${order} (${scope})`;
}

// ---------- LRC Parser & Renderer ----------
function parseLyrics(rawText) {
  if (!rawText || !rawText.trim()) {
    return { synced: false, lines: [] };
  }
  const rawLines = rawText.split(/\r?\n/);
  const timeRegex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;
  const syncedLines = [];
  const plainLines = [];

  for (const line of rawLines) {
    const matches = [...line.matchAll(timeRegex)];
    const cleanText = line.replace(timeRegex, "").trim();
    if (matches.length > 0) {
      for (const m of matches) {
        const min = parseInt(m[1], 10);
        const sec = parseInt(m[2], 10);
        const ms = m[3] ? parseInt(m[3].padEnd(3, "0").slice(0, 3), 10) : 0;
        const time = min * 60 + sec + ms / 1000;
        if (cleanText) syncedLines.push({ time, text: cleanText });
      }
    } else if (cleanText) {
      plainLines.push({ time: null, text: cleanText });
    }
  }

  if (syncedLines.length > 0) {
    syncedLines.sort((a, b) => a.time - b.time);
    return { synced: true, lines: syncedLines };
  }
  return { synced: false, lines: plainLines };
}

function renderLyricsForTrack(track) {
  const { synced, lines } = parseLyrics(track?.lrc || "");
  state.parsedLyrics = lines;
  state.isSyncedLyrics = synced;
  state.activeLyricIndex = -1;

  el.lyricsTrackHeading.textContent = track ? `${track.title} — سیاوش قمیشی` : "متن ترانه";
  el.syncStatusBadge.textContent = synced ? "هماهنگ‌شده با زمان (LRC)" : "متن ساده (بدون زمان‌بندی)";
  el.syncStatusBadge.classList.toggle("plain", !synced);

  if (lines.length === 0) {
    el.lyricsContainer.innerHTML = `<div class="lyrics-placeholder"><p>متن این ترانه هنوز ثبت نشده است. از دکمه «ویرایش آهنگ» می‌توانید متن را اضافه کنید.</p></div>`;
    return;
  }

  el.lyricsContainer.innerHTML = "";
  lines.forEach((item, idx) => {
    const div = document.createElement("div");
    div.className = `lyric-line ${synced ? "" : "plain-line"}`;
    div.dataset.index = String(idx);

    if (synced) {
      const tag = document.createElement("span");
      tag.className = "lyric-time-tag";
      tag.dir = "ltr";
      tag.textContent = formatTime(item.time);
      div.appendChild(tag);
      div.addEventListener("click", () => {
        seekToTime(item.time);
        if (!state.isPlaying) togglePlayPause();
        state.userScrolling = false;
        el.syncCurrentBtn.classList.add("hidden");
      });
    }

    const span = document.createElement("span");
    span.textContent = item.text;
    div.appendChild(span);
    el.lyricsContainer.appendChild(div);
  });

  el.lyricsContainer.scrollTop = 0;
}

function updateActiveLyric(currentTime) {
  if (!state.isSyncedLyrics || state.parsedLyrics.length === 0) return;

  let newIndex = -1;
  for (let i = state.parsedLyrics.length - 1; i >= 0; i--) {
    if (currentTime + 0.18 >= state.parsedLyrics[i].time) {
      newIndex = i;
      break;
    }
  }

  if (newIndex === state.activeLyricIndex) return;
  state.activeLyricIndex = newIndex;

  const nodes = el.lyricsContainer.querySelectorAll(".lyric-line");
  nodes.forEach((node, idx) => {
    node.classList.toggle("active", idx === newIndex);
    node.classList.toggle("past", newIndex >= 0 && idx < newIndex);
  });

  if (newIndex >= 0 && !state.userScrolling) {
    const activeNode = nodes[newIndex];
    if (activeNode) {
      activeNode.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }
}

// ---------- Unified Player Helpers (Local Audio + YouTube) ----------
function initAudioPlayer() {
  const audio = state.audioEl;
  audio.volume = Number(el.volumeSlider.value) / 100;

  audio.addEventListener("play", () => {
    if (state.sourceType !== "audio") return;
    state.isPlaying = true;
    updatePlayUI();
  });

  audio.addEventListener("pause", () => {
    if (state.sourceType !== "audio") return;
    state.isPlaying = false;
    updatePlayUI();
  });

  audio.addEventListener("timeupdate", () => {
    if (state.sourceType !== "audio") return;
    const t = audio.currentTime || 0;
    const d = audio.duration || 0;
    el.currentTime.textContent = formatTime(t);
    if (d > 0) {
      el.totalTime.textContent = formatTime(d);
      if (!state.isSeeking) {
        el.seekSlider.max = d;
        el.seekSlider.value = t;
      }
    }
    updateActiveLyric(t);
  });

  audio.addEventListener("ended", () => {
    if (state.sourceType !== "audio") return;
    state.isPlaying = false;
    updatePlayUI();
    handleTrackEnded();
  });

  audio.addEventListener("error", () => {
    if (state.sourceType !== "audio") return;
    const current = getCurrentTrack();
    showToast(`خطا در پخش فایل «${current?.title || "آهنگ"}»؛ رفتن به آهنگ بعدی...`);
    setTimeout(() => nextTrack(), 1500);
  });
}

function getCurrentPlaybackTime() {
  if (state.sourceType === "audio") {
    return state.audioEl.currentTime || 0;
  }
  if (state.ytReady && state.ytPlayer && typeof state.ytPlayer.getCurrentTime === "function") {
    return state.ytPlayer.getCurrentTime() || 0;
  }
  return 0;
}

function seekToTime(sec) {
  if (state.sourceType === "audio") {
    state.audioEl.currentTime = sec;
    return;
  }
  if (state.ytReady && state.ytPlayer && typeof state.ytPlayer.seekTo === "function") {
    state.ytPlayer.seekTo(sec, true);
  }
}

// ---------- YouTube Player ----------
function initYouTubePlayer() {
  if (typeof YT === "undefined" || !YT.Player) return;
  if (state.ytPlayer) return;

  const current = getCurrentTrack();
  state.ytPlayer = new YT.Player("youtubePlayer", {
    height: "100%",
    width: "100%",
    videoId: current?.youtubeId || "",
    playerVars: {
      autoplay: 0,
      controls: 1,
      rel: 0,
      modestbranding: 1,
      playsinline: 1,
    },
    events: {
      onReady: onPlayerReady,
      onStateChange: onPlayerStateChange,
      onError: onPlayerError,
    },
  });
}

window.onYouTubeIframeAPIReady = () => {
  initYouTubePlayer();
};

function onPlayerReady() {
  state.ytReady = true;
  const vol = Number(el.volumeSlider.value);
  state.ytPlayer.setVolume(vol);
  if (state.pendingVideoId) {
    state.ytPlayer.loadVideoById(state.pendingVideoId);
    state.pendingVideoId = null;
  }
}

function onPlayerStateChange(event) {
  if (event.data === YT.PlayerState.PLAYING) {
    state.isPlaying = true;
    updatePlayUI();
    startSyncLoop();
  } else if (event.data === YT.PlayerState.PAUSED) {
    state.isPlaying = false;
    updatePlayUI();
    stopSyncLoop();
  } else if (event.data === YT.PlayerState.ENDED) {
    state.isPlaying = false;
    updatePlayUI();
    stopSyncLoop();
    handleTrackEnded();
  } else if (event.data === YT.PlayerState.BUFFERING) {
    el.playingBadge.textContent = "در حال بارگذاری...";
  }
}

function onPlayerError() {
  const current = getCurrentTrack();
  showToast(`پخش «${current?.title || "آهنگ"}» با خطا مواجه شد؛ رفتن به آهنگ بعدی...`);
  setTimeout(() => nextTrack(), 1800);
}

function startSyncLoop() {
  stopSyncLoop();
  state.syncTimer = setInterval(() => {
    if (!state.ytReady || !state.ytPlayer || typeof state.ytPlayer.getCurrentTime !== "function") return;
    const t = state.ytPlayer.getCurrentTime() || 0;
    const d = state.ytPlayer.getDuration() || 0;
    el.currentTime.textContent = formatTime(t);
    el.totalTime.textContent = formatTime(d);
    if (!state.isSeeking && d > 0) {
      el.seekSlider.max = d;
      el.seekSlider.value = t;
    }
    updateActiveLyric(t);
  }, 150);
}

function stopSyncLoop() {
  clearInterval(state.syncTimer);
  state.syncTimer = null;
}

// ---------- Playback Actions ----------
function loadTrack(index, { autoplay = true } = {}) {
  if (state.queue.length === 0) return;
  state.queueIndex = ((index % state.queue.length) + state.queue.length) % state.queue.length;
  const track = getCurrentTrack();
  if (!track) return;

  // Update Theme Orbs
  document.documentElement.style.setProperty("--accent", track.accent || "#6366f1");
  document.documentElement.style.setProperty("--accent-2", track.accentSecondary || "#ec4899");

  // Update Metadata UI
  el.trackTitle.textContent = track.title;
  el.trackAlbum.textContent = `${track.albumTitle} • ${track.albumYear}`;
  el.currentTime.textContent = "00:00";
  el.totalTime.textContent = track.durationHint || "00:00";
  el.seekSlider.value = 0;

  renderLyricsForTrack(track);
  renderAlbums();
  renderQueue();

  const source = getPlayableSource(track);
  if (source?.type === "audio") {
    state.sourceType = "audio";
    el.youtubeWrapper.classList.add("collapsed");
    if (state.ytReady && state.ytPlayer && typeof state.ytPlayer.stopVideo === "function") {
      state.ytPlayer.stopVideo();
    }
    stopSyncLoop();
    state.audioEl.src = source.src;
    if (autoplay) {
      state.audioEl.play().catch(() => {
        state.isPlaying = false;
        updatePlayUI();
      });
    } else {
      state.isPlaying = false;
      updatePlayUI();
    }
  } else if (source?.type === "youtube") {
    state.sourceType = "youtube";
    state.audioEl.pause();
    state.audioEl.removeAttribute("src");
    if (state.ytReady && state.ytPlayer) {
      if (autoplay) {
        state.ytPlayer.loadVideoById(source.src);
      } else {
        state.ytPlayer.cueVideoById(source.src);
      }
    } else {
      state.pendingVideoId = source.src;
    }
  } else {
    state.sourceType = "audio";
    state.audioEl.pause();
    state.audioEl.removeAttribute("src");
    if (state.ytReady && state.ytPlayer && typeof state.ytPlayer.stopVideo === "function") {
      state.ytPlayer.stopVideo();
    }
    state.isPlaying = false;
    updatePlayUI();
  }
}

function stopPlayback() {
  if (state.sourceType === "audio") {
    state.audioEl.pause();
    state.audioEl.currentTime = 0;
  } else if (state.ytReady && state.ytPlayer && typeof state.ytPlayer.stopVideo === "function") {
    state.ytPlayer.stopVideo();
  }
  state.isPlaying = false;
  el.currentTime.textContent = "00:00";
  el.seekSlider.value = 0;
  updateActiveLyric(0);
  updatePlayUI();
}

function togglePlayPause() {
  const track = getCurrentTrack();
  const source = getPlayableSource(track);
  if (!track || !source) {
    showToast("ابتدا فایل صوتی یا لینک یوتیوب این آهنگ را ثبت کنید.");
    return;
  }
  if (source.type === "audio") {
    if (state.isPlaying) {
      state.audioEl.pause();
    } else {
      state.audioEl.play().catch(() => showToast("برای شروع پخش، دوباره کلیک کنید."));
    }
    return;
  }
  if (!state.ytReady || !state.ytPlayer) return;
  if (state.isPlaying) {
    state.ytPlayer.pauseVideo();
  } else {
    state.ytPlayer.playVideo();
  }
}

function nextTrack() {
  if (state.queue.length === 0) return;
  const nextIdx = (state.queueIndex + 1) % state.queue.length;
  loadTrack(nextIdx, { autoplay: true });
}

function prevTrack() {
  if (state.queue.length === 0) return;
  const prevIdx = (state.queueIndex - 1 + state.queue.length) % state.queue.length;
  loadTrack(prevIdx, { autoplay: true });
}

function handleTrackEnded() {
  if (state.repeatMode === "one") {
    seekToTime(0);
    if (state.sourceType === "audio") {
      state.audioEl.play();
    } else if (state.ytReady && state.ytPlayer) {
      state.ytPlayer.playVideo();
    }
    return;
  }
  if (state.repeatMode === "off" && state.queueIndex === state.queue.length - 1) {
    return;
  }
  nextTrack();
}

function updatePlayUI() {
  el.playIcon.classList.toggle("hidden", state.isPlaying);
  el.pauseIcon.classList.toggle("hidden", !state.isPlaying);
  el.vinylDisc.classList.toggle("spinning", state.isPlaying);
  el.playingBadge.textContent = state.isPlaying ? "در حال پخش" : "متوقف";
}

// ---------- Rendering Library & Queue ----------
function renderAlbums() {
  const query = el.searchInput.value.trim().toLowerCase();
  const current = getCurrentTrack();

  el.albumCount.textContent = state.albums.length;
  el.albumsList.innerHTML = "";

  for (const album of state.albums) {
    const filteredTracks = album.tracks.filter((t) => {
      const matchesQuery =
        !query ||
        t.title.toLowerCase().includes(query) ||
        album.title.toLowerCase().includes(query);
      return matchesQuery;
    });

    if (filteredTracks.length === 0) continue;

    const isExpanded = state.expandedAlbums.has(album.id) || Boolean(query);
    const hasPlayingTrack = current && current.albumId === album.id;

    const item = document.createElement("div");
    item.className = `album-item ${hasPlayingTrack ? "active" : ""}`;

    const head = document.createElement("div");
    head.className = "album-row-head";
    head.innerHTML = `
      <div class="album-row-info">
        <div class="album-mini-cover" style="background: ${album.coverGradient}"></div>
        <div>
          <div class="album-row-title">${album.title}</div>
          <div class="album-row-sub">${album.year} • ${filteredTracks.length} ترانه</div>
        </div>
      </div>
      <button class="chip-btn play-album-btn" title="پخش تصادفی این آلبوم">پخش تصادفی</button>
    `;

    head.addEventListener("click", (e) => {
      if (e.target.closest(".play-album-btn")) {
        e.stopPropagation();
        state.shuffle = true;
        el.shuffleBtn.classList.add("active");
        buildQueue({ albumId: album.id, preferPlayable: true });
        loadTrack(0, { autoplay: true });
        showToast(`پخش تصادفی آلبوم «${album.title}» شروع شد`);
        return;
      }
      if (state.expandedAlbums.has(album.id)) {
        state.expandedAlbums.delete(album.id);
      } else {
        state.expandedAlbums.add(album.id);
      }
      renderAlbums();
    });

    item.appendChild(head);

    if (isExpanded) {
      const tracksWrap = document.createElement("div");
      tracksWrap.className = "album-tracks";
      for (const track of filteredTracks) {
        const row = document.createElement("div");
        const isCurrent = current && current.id === track.id;
        row.className = `track-row ${isCurrent ? "playing" : ""}`;
        row.innerHTML = `
          <span>${track.title}</span>
          <span class="track-status-dot ${getPlayableSource(track) ? "ready" : "empty"}" title="${
            getPlayableSource(track) ? "آماده پخش" : "فایل یا لینک ثبت نشده"
          }"></span>
        `;
        row.addEventListener("click", () => {
          buildQueue({ albumId: null, preferPlayable: false, startTrackId: track.id });
          loadTrack(0, { autoplay: true });
        });
        tracksWrap.appendChild(row);
      }
      item.appendChild(tracksWrap);
    }

    el.albumsList.appendChild(item);
  }
}

function renderQueue() {
  el.queueCount.textContent = state.queue.length;
  el.queueList.innerHTML = "";
  state.queue.forEach((track, idx) => {
    const row = document.createElement("div");
    row.className = `track-row ${idx === state.queueIndex ? "playing" : ""}`;
    row.innerHTML = `
      <span>${idx + 1}. ${track.title} <small style="opacity:0.6">(${track.albumTitle})</small></span>
      <span class="track-status-dot ${getPlayableSource(track) ? "ready" : "empty"}"></span>
    `;
    row.addEventListener("click", () => loadTrack(idx, { autoplay: true }));
    el.queueList.appendChild(row);
  });
}

// ---------- Birthday Personalization ----------
function renderBirthdayBanner() {
  el.birthdayHeadline.innerHTML = `${state.birthday.headline} <span id="recipientName" class="gradient-text">${state.birthday.recipientName}</span>`;
  el.birthdaySubtext.textContent = state.birthday.subtext;
}

// ---------- Studio Modal & Live Tap-to-Sync ----------
function openStudioForTrack(trackId = null) {
  populateStudioSelects();
  const targetId = trackId || getCurrentTrack()?.id || state.albums[0]?.tracks[0]?.id;
  if (targetId) {
    el.studioTrackSelect.value = targetId;
    loadTrackIntoStudio(targetId);
  }
  el.studioModal.classList.remove("hidden");
}

function populateStudioSelects() {
  el.studioTrackSelect.innerHTML = "";
  el.studioAlbumSelect.innerHTML = "";

  for (const album of state.albums) {
    const optAlbum = document.createElement("option");
    optAlbum.value = album.id;
    optAlbum.textContent = `${album.title} (${album.year})`;
    el.studioAlbumSelect.appendChild(optAlbum);

    for (const track of album.tracks) {
      const optTrack = document.createElement("option");
      optTrack.value = track.id;
      optTrack.textContent = `${track.title} — ${album.title}`;
      el.studioTrackSelect.appendChild(optTrack);
    }
  }
}

function loadTrackIntoStudio(trackId) {
  state.editingTrackId = trackId;
  for (const album of state.albums) {
    const found = album.tracks.find((t) => t.id === trackId);
    if (found) {
      el.studioAlbumSelect.value = album.id;
      el.studioTitleInput.value = found.title;
      el.studioPoetInput.value = found.poet || "";
      el.studioYoutubeInput.value = found.youtubeId || "";
      el.studioLyricsInput.value = found.lrc || "";
      return;
    }
  }
}

function startTapSync() {
  const raw = el.studioLyricsInput.value.trim();
  if (!raw) {
    showToast("ابتدا متن ترانه را در کادر وارد کنید.");
    return;
  }
  const cleanLines = raw
    .split(/\r?\n/)
    .map((l) => l.replace(/\[\d{1,2}:\d{2}(?:\.\d{1,3})?\]/g, "").trim())
    .filter(Boolean);

  if (cleanLines.length === 0) return;

  state.tapSync = {
    active: true,
    lines: cleanLines,
    index: 0,
    stamped: [],
  };
  el.tapSyncPanel.classList.remove("hidden");
  el.tapSyncPreviewLine.textContent = cleanLines[0];
  showToast("آهنگ را پخش کنید و با رسیدن به هر خط Space بزنید.");
}

function stampTapSyncLine() {
  if (!state.tapSync.active) return;
  const currentTime = getCurrentPlaybackTime();
  const line = state.tapSync.lines[state.tapSync.index];
  state.tapSync.stamped.push(`${formatLrcTimestamp(currentTime)} ${line}`);
  state.tapSync.index++;

  if (state.tapSync.index >= state.tapSync.lines.length) {
    el.studioLyricsInput.value = state.tapSync.stamped.join("\n");
    stopTapSync();
    showToast("زمان‌بندی همه خط‌ها با موفقیت ثبت شد!");
  } else {
    el.tapSyncPreviewLine.textContent = state.tapSync.lines[state.tapSync.index];
    el.studioLyricsInput.value = [
      ...state.tapSync.stamped,
      ...state.tapSync.lines.slice(state.tapSync.index),
    ].join("\n");
  }
}

function stopTapSync() {
  state.tapSync.active = false;
  el.tapSyncPanel.classList.add("hidden");
}

// ---------- Confetti Celebration ----------
function launchConfetti() {
  const canvas = el.confettiCanvas;
  const ctx = canvas.getContext("2d");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const colors = ["#a5b4fc", "#f472b6", "#fde68a", "#38bdf8", "#34d399"];
  const particles = Array.from({ length: 85 }, () => ({
    x: Math.random() * canvas.width,
    y: -20 - Math.random() * 140,
    r: 3 + Math.random() * 4,
    vx: (Math.random() - 0.5) * 3.5,
    vy: 2.5 + Math.random() * 4,
    color: colors[Math.floor(Math.random() * colors.length)],
    alpha: 1,
  }));

  let frame = 0;
  function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.04;
      if (frame > 90) p.alpha -= 0.015;
      if (p.alpha > 0 && p.y < canvas.height + 20) {
        alive = true;
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    frame++;
    if (alive && frame < 200) {
      requestAnimationFrame(tick);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }
  requestAnimationFrame(tick);
}

// ---------- Event Listeners ----------
function bindEvents() {
  // Tabs
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(`${btn.dataset.tab}Tab`).classList.add("active");
    });
  });

  // Transport
  el.playPauseBtn.addEventListener("click", togglePlayPause);
  el.stopBtn.addEventListener("click", stopPlayback);
  el.nextBtn.addEventListener("click", nextTrack);
  el.prevBtn.addEventListener("click", prevTrack);
  el.openLibraryDrawerBtn.addEventListener("click", () => el.libraryDrawer.classList.remove("hidden"));
  el.libraryDrawer.addEventListener("click", (e) => {
    if (e.target === el.libraryDrawer) el.libraryDrawer.classList.add("hidden");
  });

  el.shuffleBtn.addEventListener("click", () => {
    state.shuffle = !state.shuffle;
    el.shuffleBtn.classList.toggle("active", state.shuffle);
    const currentId = getCurrentTrack()?.id;
    buildQueue({ albumId: state.activeAlbumFilter, preferPlayable: true, startTrackId: currentId });
    showToast(state.shuffle ? "پخش تصادفی روشن شد" : "پخش ترتیبی روشن شد");
  });

  el.shuffleAllHeaderBtn.addEventListener("click", () => {
    state.shuffle = true;
    el.shuffleBtn.classList.add("active");
    buildQueue({ albumId: null, preferPlayable: true });
    loadTrack(0, { autoplay: true });
    showToast("پخش تصادفی کل آلبوم‌ها");
  });

  el.reshuffleBtn.addEventListener("click", () => {
    buildQueue({ albumId: state.activeAlbumFilter, preferPlayable: true });
    loadTrack(0, { autoplay: true });
    showToast("صف پخش دوباره بُر زده شد");
  });

  el.repeatBtn.addEventListener("click", () => {
    const modes = ["all", "one", "off"];
    state.repeatMode = modes[(modes.indexOf(state.repeatMode) + 1) % modes.length];
    el.repeatBtn.classList.toggle("active", state.repeatMode !== "off");
    el.repeatOneBadge.classList.toggle("hidden", state.repeatMode !== "one");
    const labels = { all: "تکرار کل صف", one: "تکرار همین آهنگ", off: "تکرار خاموش" };
    showToast(labels[state.repeatMode]);
  });

  // Seek & Volume
  el.seekSlider.addEventListener("input", () => {
    state.isSeeking = true;
    el.currentTime.textContent = formatTime(Number(el.seekSlider.value));
  });
  el.seekSlider.addEventListener("change", () => {
    const target = Number(el.seekSlider.value);
    seekToTime(target);
    state.isSeeking = false;
  });

  el.volumeSlider.addEventListener("input", () => {
    const v = Number(el.volumeSlider.value);
    el.volumeValue.textContent = `${v}%`;
    state.audioEl.volume = v / 100;
    if (state.ytReady && state.ytPlayer) {
      state.ytPlayer.setVolume(v);
    }
  });

  // Search
  el.searchInput.addEventListener("input", renderAlbums);

  // Lyrics Controls
  el.fontMinusBtn.addEventListener("click", () => {
    state.lyricFontSize = Math.max(0.95, state.lyricFontSize - 0.12);
    document.documentElement.style.setProperty("--lyric-size", `${state.lyricFontSize}rem`);
  });
  el.fontPlusBtn.addEventListener("click", () => {
    state.lyricFontSize = Math.min(2.1, state.lyricFontSize + 0.12);
    document.documentElement.style.setProperty("--lyric-size", `${state.lyricFontSize}rem`);
  });

  const markManualScroll = () => {
    if (!state.isSyncedLyrics) return;
    state.userScrolling = true;
    el.syncCurrentBtn.classList.remove("hidden");
    clearTimeout(state.userScrollTimer);
    state.userScrollTimer = setTimeout(() => {
      state.userScrolling = false;
      el.syncCurrentBtn.classList.add("hidden");
    }, 5000);
  };
  el.lyricsContainer.addEventListener("wheel", markManualScroll, { passive: true });
  el.lyricsContainer.addEventListener("touchstart", markManualScroll, { passive: true });

  el.syncCurrentBtn.addEventListener("click", () => {
    state.userScrolling = false;
    el.syncCurrentBtn.classList.add("hidden");
    const activeNode = el.lyricsContainer.querySelector(".lyric-line.active");
    if (activeNode) activeNode.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  // Modals close
  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.getElementById(btn.dataset.close).classList.add("hidden");
      stopTapSync();
    });
  });

  // Birthday Modal
  el.openBirthdayModalBtn.addEventListener("click", () => {
    el.inputRecipientName.value = state.birthday.recipientName;
    el.inputHeadline.value = state.birthday.headline;
    el.inputSubtext.value = state.birthday.subtext;
    el.birthdayModal.classList.remove("hidden");
  });

  el.saveBirthdayBtn.addEventListener("click", () => {
    state.birthday.recipientName = el.inputRecipientName.value.trim() || "عزیزم";
    state.birthday.headline = el.inputHeadline.value.trim() || "تولدت مبارک";
    state.birthday.subtext = el.inputSubtext.value.trim() || "";
    saveBirthdayConfig();
    renderBirthdayBanner();
    el.birthdayModal.classList.add("hidden");
    launchConfetti();
    showToast("پیام تولد ذخیره شد");
  });

  el.celebrateBtn.addEventListener("click", launchConfetti);

  // Studio Modal
  el.openStudioBtn.addEventListener("click", () => openStudioForTrack());

  el.studioTrackSelect.addEventListener("change", () => {
    loadTrackIntoStudio(el.studioTrackSelect.value);
  });

  el.newTrackModeBtn.addEventListener("click", () => {
    state.editingTrackId = null;
    el.studioTitleInput.value = "";
    el.studioPoetInput.value = "";
    el.studioYoutubeInput.value = "";
    el.studioLyricsInput.value = "";
    showToast("مشخصات آهنگ جدید را وارد کنید و ذخیره بزنید.");
  });

  el.saveStudioTrackBtn.addEventListener("click", () => {
    const albumId = el.studioAlbumSelect.value;
    const title = el.studioTitleInput.value.trim();
    if (!title) {
      showToast("لطفاً نام آهنگ را وارد کنید.");
      return;
    }
    const poet = el.studioPoetInput.value.trim();
    const youtubeId = extractYoutubeId(el.studioYoutubeInput.value);
    const lrc = el.studioLyricsInput.value.trim();

    const targetAlbum = state.albums.find((a) => a.id === albumId);
    if (!targetAlbum) return;

    let savedId = state.editingTrackId;
    if (savedId) {
      // Remove from old album if moved, or update in place
      for (const alb of state.albums) {
        const idx = alb.tracks.findIndex((t) => t.id === savedId);
        if (idx !== -1) {
          if (alb.id === albumId) {
            alb.tracks[idx] = { ...alb.tracks[idx], title, poet, youtubeId, lrc };
          } else {
            const [moved] = alb.tracks.splice(idx, 1);
            targetAlbum.tracks.push({ ...moved, title, poet, youtubeId, lrc });
          }
          break;
        }
      }
    } else {
      savedId = `custom-${Date.now()}`;
      targetAlbum.tracks.push({ id: savedId, title, poet, youtubeId, lrc });
    }

    saveAlbums();
    el.studioModal.classList.add("hidden");
    stopTapSync();
    buildQueue({ albumId: null, preferPlayable: false, startTrackId: savedId });
    loadTrack(0, { autoplay: Boolean(youtubeId) });
    showToast(`آهنگ «${title}» ذخیره شد!`);
  });

  // Tap to Sync
  el.startTapSyncBtn.addEventListener("click", startTapSync);
  el.tapStampBtn.addEventListener("click", stampTapSyncLine);
  el.stopTapSyncBtn.addEventListener("click", stopTapSync);

  // Backup Export / Import / Reset
  el.exportDataBtn.addEventListener("click", () => {
    const payload = { birthday: state.birthday, albums: state.albums };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "siavash-birthday-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  });

  el.importDataInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (Array.isArray(parsed.albums)) {
          state.albums = parsed.albums;
          saveAlbums();
        }
        if (parsed.birthday) {
          state.birthday = { ...DEFAULT_BIRTHDAY_CONFIG, ...parsed.birthday };
          saveBirthdayConfig();
          renderBirthdayBanner();
        }
        buildQueue({ albumId: null, preferPlayable: true });
        loadTrack(0, { autoplay: false });
        populateStudioSelects();
        showToast("فایل پشتیبان با موفقیت بارگذاری شد.");
      } catch {
        showToast("فرمت فایل JSON معتبر نیست.");
      }
    };
    reader.readAsText(file);
  });

  el.resetDataBtn.addEventListener("click", () => {
    localStorage.removeItem(STORAGE_ALBUMS_KEY);
    localStorage.removeItem(STORAGE_BIRTHDAY_KEY);
    state.albums = structuredClone(DEFAULT_ALBUMS);
    state.birthday = { ...DEFAULT_BIRTHDAY_CONFIG };
    renderBirthdayBanner();
    buildQueue({ albumId: null, preferPlayable: true });
    loadTrack(0, { autoplay: false });
    populateStudioSelects();
    showToast("اطلاعات به حالت پیش‌فرض بازگشت.");
  });

  // Keyboard shortcuts
  window.addEventListener("keydown", (e) => {
    if (state.tapSync.active && e.code === "Space") {
      e.preventDefault();
      stampTapSyncLine();
      return;
    }
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    if (e.code === "Space") {
      e.preventDefault();
      togglePlayPause();
    } else if (e.key.toLowerCase() === "s") {
      el.shuffleBtn.click();
    }
  });
}

// ---------- Boot ----------
function init() {
  renderBirthdayBanner();
  initAudioPlayer();
  bindEvents();
  buildQueue({ albumId: null, preferPlayable: true });
  loadTrack(0, { autoplay: false });
  initYouTubePlayer();

  const introSplash = document.getElementById("introSplash");
  setTimeout(() => {
    if (introSplash) {
      introSplash.classList.add("fade-out");
      setTimeout(() => introSplash.remove(), 700);
    }
    if (state.birthday.showCelebrationOnLoad) {
      launchConfetti();
    }
  }, 2000);
}

init();
