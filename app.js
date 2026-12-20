const byId = id => document.getElementById(id);
const buttons = selector => [...document.querySelectorAll(selector)];
const put = (id, text) => { byId(id).textContent = text; };

function selectButton(group, selected) {
  group.forEach(button => button.setAttribute("aria-pressed", String(button === selected)));
}

// Each case has its own shareable URL, including links from the original portfolio.
const projects = buttons(".work");
const filters = buttons("[data-filter]");
const cases = buttons(".case");
const homeTitle = document.title;

filters.forEach(button => button.addEventListener("click", () => {
  selectButton(filters, button);
  const category = button.dataset.filter;
  projects.forEach(project => {
    project.hidden = category !== "all" && category !== project.dataset.type;
  });
}));

function showRoute() {
  const route = location.hash.slice(1);
  const current = cases.find(article => article.id === route);
  const isDetail = Boolean(current);
  const popup = document.querySelector("dialog[open]");
  if (popup) finishClose(popup);
  stopInline();
  byId("overview").hidden = isDetail;
  byId("case-view").hidden = !isDetail;
  cases.forEach(article => { article.hidden = article !== current; });
  if (current) {
    const title = current.querySelector("h1");
    document.title = title.textContent + " · 吴信源";
    const next = cases[(cases.indexOf(current) + 1) % cases.length];
    byId("next-case").href = "#" + next.id;
    window.scrollTo({ top: 0, behavior: "instant" });
    title.focus({ preventScroll: true });
    return;
  }
  document.title = homeTitle;
  const section = ["projects", "engineering"].includes(route) ? byId(route) : byId("top");
  section.scrollIntoView({ behavior: "instant" });
}

// The build streams the media after the layout. A tab can be opened before its
// bytes arrive, so refresh only elements still pointing at that asset.
const packed = document.documentElement.hasAttribute("data-packed");
const offline = location.protocol === "file:";
const pictures = new Map();
const recordings = new Map();
function mediaUrl(encoded, type) {
  const data = Uint8Array.from(atob(encoded), ch => ch.charCodeAt(0));
  return URL.createObjectURL(new Blob([data], { type }));
}
function updateImage(image, key) {
  image.dataset.shot = key;
  const original = "assets/" + key + ".webp";
  const source = pictures.get(key) || (!packed && original);
  if (source) image.src = source;
  else image.removeAttribute("src");
  const link = image.closest("a.capture");
  if (link) link.href = offline && source ? source : original;
  if (image.closest("#viewer")) byId("viewer").querySelector(".original").href = offline && source ? source : original;
}
function addShot(key, data) {
  const source = mediaUrl(data, "image/webp");
  pictures.set(key, source);
  buttons("img[data-shot]").filter(image => image.dataset.shot === key)
    .forEach(image => updateImage(image, key));
  buttons("video[data-cover]").filter(video => video.dataset.cover === key)
    .forEach(video => { video.poster = source; });
}

// Share the motion between the feature gallery, screenshots and receipt samples.
// Mid-transition clicks replace the pending update, never queue older selections.
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const switches = new WeakMap();
function switchPanel(panel, direction, update, caption) {
  const last = switches.get(panel);
  if (reduceMotion.matches || !panel.animate || !panel.offsetWidth) {
    last?.motion.cancel();
    switches.delete(panel);
    update();
    return;
  }
  if (last?.leaving) {
    last.update = update;
    last.direction = direction;
    return;
  }
  const style = getComputedStyle(panel);
  const start = { opacity: style.opacity, transform: style.transform };
  last?.motion.cancel();
  const state = { direction, update, leaving: true };
  switches.set(panel, state);
  state.motion = panel.animate([
    start, { opacity: 0, transform: "translateX(" + (-10 * direction) + "px)" }
  ], { duration: 100, easing: "ease-in", fill: "forwards" });
  state.motion.onfinish = () => {
    if (switches.get(panel) !== state) return;
    state.leaving = false;
    state.update();
    state.motion.cancel();
    state.motion = panel.animate([
      { opacity: 0, transform: "translateX(" + (15 * state.direction) + "px)" },
      { opacity: 1, transform: "translateX(0)" }
    ], { duration: 235, easing: "cubic-bezier(.18,.72,.25,1)" });
    if (caption) caption.animate([
      { opacity: 0, transform: "translateY(4px)" },
      { opacity: 1, transform: "translateY(0)" }
    ], { duration: 210, easing: "ease-out" });
    state.motion.onfinish = () => {
      if (switches.get(panel) === state) switches.delete(panel);
    };
  };
}

// Product screenshots and full-size preview
const galleries = [
  {
    attribute: "data-gallery",
    id: "karmapp",
    shots: {
      canvas: ["karmapp-canvas", "Canvas 谱面预览", byId("karmapp-caption").textContent],
      search: ["karmapp-search", "通过歌名、别名或曲速查找谱面", "忘了完整歌名，可以搜别名。想练快歌，可以按每分钟的节拍数（BPM）查找，再筛选难度。"],
      detail: ["karmapp-chart-detail", "同一首歌的官方难度、拟合难度、技巧标签和平均达成率", "这首歌的官方难度是 14.8，Karmapp 根据玩家数据估计为 14.44。也可以一起看技巧标签和平均成绩，判断它是否适合今天练。"],
      analysis: ["karmapp-analysis", "不同按键技巧和协调能力的雷达图", "看橙色雷达图。这名玩家擅长连续扫过相邻按键，手要大幅移动时表现相对弱，下一步可以针对这类动作选曲。"],
      b50: ["karmapp-b50", "B50 的总评、分组和单曲明细", "旧曲 35 条成绩贡献 10,998 分，新曲 15 条贡献 4,595 分，合计 15,593 分。每张卡片都列出了该曲目贡献了多少分。"],
      records: ["karmapp-records", "全曲成绩列表、达成情况和筛选项", "想找哪些曲子还没达标，可以把所有成绩按版本、难度或达成率筛一遍，再点进单曲看自己的成绩。"],
      recommend: ["karmapp-recommend", "按目标评分生成的练习曲列表", "输入目标总评分，看看哪些曲子值得先练。每首歌会给出目标达成率和预估的涨分空间。"],
      rhythm: ["karmapp-rhythm", "彩印节奏条", "音符按时间排列。跟着节奏条读每个落点，可以先数清连打的节奏，再回圆形谱面找按键位置。"],
      annotation: ["karmapp-annotation", "AI 共建中的谱面标注入口和规则", "获资格的玩家可以提交谱面技巧标签，补充哪些曲子主要考验连打、移动或协调等动作。"]
    }
  },
  {
    attribute: "data-bp-shot",
    id: "bp",
    shots: {
      recharge: ["karmabp-recharge", "充值界面", "选择预设充值金额，或输入自定义金额。"],
      select: ["karmabp-select", "机厅选择界面", "选择目标机厅，查看对应的币价。"],
      amount: ["karmabp-amount", "选币数量界面", "根据余额与币价选择所需币数。"],
      confirm: ["karmabp-confirm", "订单确认界面", "确认机厅、币价、数量和金额等订单信息。"],
      queue: ["karmabp-queue", "出币排队界面", "查看取币队列位置和预计等待时间，或退出队列。"]
    }
  },
  {
    attribute: "data-review-shot",
    id: "review",
    shots: {
      review: ["handreview-actual-review", "手元复盘工作台同步回放与人工标记", "原片与谱面同步到第 60 帧，核对候选音符的局部光效。"],
      calibration: ["handreview-calibration", "八点校准界面", "标记八个判定点，让谱面的位置对应到原片中的击打区域。"]
    }
  }
];

for (const { attribute, id, shots } of galleries) {
  const group = buttons("[" + attribute + "]");
  const image = byId(id + "-image");
  const panel = image.closest(".feature-stage") || image.closest(".capture");
  const note = byId(id + "-caption");
  const rhythm = id === "karmapp" && panel.querySelector(".rhythm-play");
  const chart = id === "karmapp" && panel.querySelector(".chart-play");
  group.forEach((button, index) => button.addEventListener("click", () => {
    const previous = group.findIndex(item => item.getAttribute("aria-pressed") === "true");
    if (index === previous) return;
    const key = button.getAttribute(attribute);
    const [file, alt, caption] = shots[key];
    selectButton(group, button);
    if (chart) stopInline();
    switchPanel(panel, Math.sign(index - previous), () => {
      const recording = key === "canvas" || key === "rhythm";
      if (chart) {
        stopInline();
        chart.hidden = key !== "canvas";
        rhythm.hidden = key !== "rhythm";
        image.closest("a").hidden = recording;
      }
      if (!recording) {
        updateImage(image, file);
        image.alt = alt;
      }
      note.textContent = caption;
    }, note);
  }));
}

const viewer = byId("viewer");
let opener;
let zoom;

// Anchor the enlarged image to the bounds of its thumbnail. The header appears
// as the surrounding frame opens, without stretching the image itself.
function compactFrame(dialog) {
  const box = dialog.getBoundingClientRect();
  const source = opener.getBoundingClientRect();
  const still = dialog === viewer;
  const target = still ? viewer.querySelector("img").getBoundingClientRect() : box;
  const scale = still && source.width && target.width ? source.width / target.width : Math.min(.52, Math.max(.2, source.width / box.width));
  const left = source.left + source.width / 2 - box.left - (target.left - box.left + target.width / 2) * scale;
  const top = source.top + source.height / 2 - box.top - (target.top - box.top + target.height / 2) * scale;
  const inset = still ? Math.max(0, target.top - box.top) : 0;
  return {
    transform: "translate(" + left + "px, " + top + "px) scale(" + scale + ")",
    clipPath: "inset(" + inset + "px 0 0 round " + (still ? 14 / scale : 32) + "px)",
    opacity: still ? 1 : 0
  };
}
const fullFrame = { transform: "translate(0px, 0px) scale(1)", clipPath: "inset(0px 0 0 round 18px)", opacity: 1 };
function expand(dialog, source) {
  stopInline();
  opener = source;
  dialog.showModal();
  dialog.scrollTop = 0;
  // Settle the backdrop's initial style before starting its fade.
  getComputedStyle(dialog, "::backdrop").opacity;
  if (dialog === viewer) getComputedStyle(viewer.querySelector(".dialog-head")).opacity;
  dialog.classList.add("expanded");
  if (reduceMotion.matches || !dialog.animate) return;
  const start = compactFrame(dialog);
  opener.closest(".capture")?.classList.add("previewing");
  zoom = dialog.animate([start, fullFrame], { duration: 345, easing: "cubic-bezier(.2,.78,.22,1)" });
}
function finishClose(dialog) {
  if (dialog === reel && activeClip) stopReel();
  zoom?.cancel();
  zoom = null;
  opener?.closest(".capture")?.classList.remove("previewing");
  dialog.classList.remove("expanded", "closing");
  dialog.close();
  opener = null;
}
function collapse(dialog) {
  if (!dialog.open || dialog.classList.contains("closing")) return;
  if (dialog === reel) stopReel();
  if (!zoom || reduceMotion.matches || !opener?.offsetWidth) return finishClose(dialog);
  dialog.classList.remove("expanded");
  dialog.classList.add("closing");
  // A quick Escape can interrupt the opening animation halfway through.
  const style = getComputedStyle(dialog);
  const start = { transform: style.transform, clipPath: style.clipPath, opacity: style.opacity };
  zoom.cancel();
  zoom = dialog.animate([start, compactFrame(dialog)], {
    duration: 235, easing: "cubic-bezier(.37,0,.26,1)", fill: "forwards"
  });
  zoom.onfinish = () => finishClose(dialog);
}
buttons(".capture").forEach(link => link.addEventListener("click", event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || !viewer.showModal) return;
  event.preventDefault();
  // If the user taps during the fade, zoom the most recent selection.
  const panel = link.closest(".feature-stage") || link;
  const change = switches.get(panel);
  if (change) {
    switches.delete(panel);
    change.motion.cancel();
    if (change.leaving) change.update();
    if (link.hidden) return;
  }
  const image = viewer.querySelector("img");
  const thumb = link.querySelector("img");
  image.alt = thumb.alt;
  // Reserve the final rectangle even during the first decode of a new image.
  const width = thumb.naturalWidth || thumb.width;
  const height = thumb.naturalHeight || thumb.height;
  if (width && height) {
    image.style.aspectRatio = width + " / " + height;
    image.style.width = "min(" + width + "px, 96vw, " + 82 * width / height + "dvh)";
  }
  if (thumb.dataset.shot) updateImage(image, thumb.dataset.shot);
  else image.src = link.href;
  viewer.querySelector(".original").href = link.href;
  expand(viewer, thumb);
}));

// Reuse one local copy per recording, including on mobile and in the offline file.
const reel = byId("reel");
const videoTabs = buttons("[data-video]");
const clips = buttons(".clip");
let activeClip = "";
let waitTimer;
function statusMessage(text, retry = false) {
  put("video-status", text);
  byId("retry").hidden = !retry;
}
function addClip(id, data) {
  const url = mediaUrl(data, "video/mp4");
  recordings.set(id, url);
  if (offline) {
    buttons("[data-clip]").filter(a => a.dataset.clip === id).forEach(a => { a.href = url; });
    buttons("[data-inline]").filter(a => inlineClip(a) === id).forEach(a => { a.href = url; });
  }
  if (inlineLink && inlineClip(inlineLink) === id && waitingInline) startInline();
  const video = byId("clip-" + id)?.querySelector("video");
  if (!video) return;
  if (reel.open && activeClip === id && (!video.src || video.readyState < 2 || video.error)) {
    startClip(id);
  }
}
function startClip(id, original = false) {
  clearTimeout(waitTimer);
  const video = byId("clip-" + id).querySelector("video");
  const fallback = video.dataset.original;
  const url = original || !packed ? fallback : recordings.get(id);
  if (!url) {
    statusMessage("录屏正在加载，稍后自动播放…");
    waitTimer = setTimeout(() => {
      if (!offline) startClip(id, true);
      else statusMessage("文件尚未加载完整，请重试。", true);
    }, 6000);
    return;
  }
  if (video.getAttribute("src") !== url || video.error) video.src = url;
  video.currentTime = 0;
  video.playbackRate = 1;
  statusMessage("正在准备播放…");
  waitTimer = setTimeout(() => {
    if (!video.currentTime) statusMessage("加载较慢，可重试或查看项目截图。", true);
  }, 6500);
  video.play().catch(error => {
    if (activeClip !== id || error.name === "AbortError" || video.error) return;
    clearTimeout(waitTimer);
    statusMessage("请点击播放器内的播放键。", true);
  });
}
clips.forEach(clip => {
  const video = clip.querySelector("video");
  const id = clip.id.slice(5);
  if (!packed) video.dataset.original = video.getAttribute("src");
  video.addEventListener("playing", () => {
    if (activeClip !== id || !reel.open) { video.pause(); return; }
    clearTimeout(waitTimer);
    statusMessage("");
  });
  video.addEventListener("error", () => {
    if (activeClip !== id || !reel.open) return;
    clearTimeout(waitTimer);
    if (!offline && video.src.startsWith("blob:")) startClip(id, true);
    else statusMessage("录屏未能播放，可重试或查看项目截图。", true);
  });
});
byId("retry").addEventListener("click", () => playClip(activeClip));
const canvasVideo = byId("clip-canvas").querySelector("video");
byId("slow").addEventListener("click", () => {
  canvasVideo.playbackRate = canvasVideo.playbackRate === 0.5 ? 1 : 0.5;
  if (canvasVideo.paused && canvasVideo.src) {
    canvasVideo.play().catch(() => statusMessage("请点击播放器内的播放键。", true));
  }
});
canvasVideo.addEventListener("ratechange", () => {
  const slow = canvasVideo.playbackRate === 0.5;
  byId("slow").setAttribute("aria-pressed", String(slow));
  put("slow", slow ? "恢复原速" : "半速播放");
});

function playClip(id, source) {
  activeClip = id;
  selectButton(videoTabs, videoTabs.find(tab => tab.dataset.video === id));
  for (const clip of clips) {
    const video = clip.querySelector("video");
    clip.hidden = clip.id !== "clip-" + id;
    if (clip.hidden) {
      video.pause();
    } else {
      byId("source-video").hidden = offline;
      byId("source-video").href = video.dataset.original;
    }
  }
  if (!reel.open) expand(reel, source);
  startClip(id);
}

buttons("[data-clip]").forEach(link => link.addEventListener("click", event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || !reel.showModal) return;
  event.preventDefault();
  playClip(link.dataset.clip, link);
}));
videoTabs.forEach(tab => tab.addEventListener("click", () => playClip(tab.dataset.video)));
function stopReel() {
  clearTimeout(waitTimer);
  activeClip = "";
  reel.querySelectorAll("video").forEach(video => video.pause());
}
document.querySelectorAll("dialog").forEach(dialog => {
  dialog.querySelector(".close").addEventListener("click", () => collapse(dialog));
  dialog.addEventListener("cancel", event => {
    event.preventDefault();
    collapse(dialog);
  });
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) collapse(dialog);
  });
});

// The two chart cards share a single player and the same recording as the reel.
const inlinePlayer = byId("inline-player");
const inlineVideo = inlinePlayer.querySelector("video");
const inlineSeek = byId("inline-seek");
const inlineToggle = byId("inline-toggle");
const inlineSpeed = byId("inline-speed");
const originalInline = new Map(buttons("[data-inline]").map(link => [link, link.href]));
function inlineClip(link) {
  return link.dataset.inline || "canvas";
}
let inlineLink;
let waitingInline = false;
let inlineTimer;

function stopInline() {
  if (!inlineLink) return;
  clearTimeout(inlineTimer);
  waitingInline = false;
  inlineVideo.pause();
  inlinePlayer.hidden = true;
  inlineLink.hidden = false;
  inlineLink = null;
}
function updateInlineTime() {
  const seconds = inlineVideo.currentTime || 0;
  inlineSeek.value = seconds;
  inlineSeek.setAttribute("aria-valuetext", seconds.toFixed(1) + " 秒");
  put("inline-time", "00:" + String(Math.floor(seconds)).padStart(2, "0"));
}
function updateInlineButton() {
  const playing = !inlineVideo.paused;
  inlinePlayer.classList.toggle("playing", playing);
  const label = playing ? "暂停" : inlineVideo.ended ? "重新播放" : "播放";
  inlineToggle.setAttribute("aria-label", label);
  inlineToggle.title = label;
}
function resumeInline() {
  inlineVideo.play().catch(error => {
    if (!inlineLink || error.name === "AbortError" || inlineVideo.error) return;
    put("inline-status", "点击画面继续播放");
  });
}
function startInline(original = false) {
  clearTimeout(inlineTimer);
  const url = original || !packed ? originalInline.get(inlineLink) : recordings.get(inlineClip(inlineLink));
  waitingInline = !url;
  put("inline-status", "正在加载录屏…");
  if (!url) {
    inlineTimer = setTimeout(() => {
      if (!offline) startInline(true);
      else put("inline-status", "点击画面重试");
    }, 6000);
    return;
  }
  inlineTimer = setTimeout(() => {
    if (inlineVideo.readyState < 2) put("inline-status", "加载较慢，点击重试");
  }, 6500);
  if (inlineVideo.getAttribute("src") !== url || inlineVideo.error) inlineVideo.src = url;
  inlineVideo.currentTime = 0;
  inlineVideo.playbackRate = 1;
  inlineSpeed.setAttribute("aria-pressed", "false");
  put("inline-speed", "半速");
  updateInlineTime();
  resumeInline();
}
function toggleInline() {
  if (waitingInline || inlineVideo.error || !inlineVideo.src || inlineVideo.readyState < 2) startInline();
  else if (inlineVideo.paused) resumeInline();
  else inlineVideo.pause();
}
buttons("[data-inline]").forEach(link => link.addEventListener("click", event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  stopInline();
  inlineLink = link;
  const poster = link.querySelector("img");
  inlineVideo.poster = poster.src;
  inlineVideo.setAttribute("aria-label", poster.alt);
  link.parentElement.append(inlinePlayer);
  link.hidden = true;
  inlinePlayer.hidden = false;
  inlineToggle.focus({ preventScroll: true });
  startInline();
}));
inlineVideo.addEventListener("playing", () => {
  if (!inlineLink) { inlineVideo.pause(); return; }
  clearTimeout(inlineTimer);
  put("inline-status", "");
});
inlineVideo.addEventListener("error", () => {
  if (!inlineLink) return;
  clearTimeout(inlineTimer);
  if (!offline && inlineVideo.src.startsWith("blob:")) startInline(true);
  else put("inline-status", "点击画面重试");
});
inlineVideo.addEventListener("loadedmetadata", () => { inlineSeek.max = inlineVideo.duration; });
inlineVideo.addEventListener("timeupdate", updateInlineTime);
["play", "pause", "ended"].forEach(name => inlineVideo.addEventListener(name, updateInlineButton));
inlineVideo.addEventListener("click", toggleInline);
inlineToggle.addEventListener("click", toggleInline);
inlineSeek.addEventListener("input", () => {
  if (inlineVideo.readyState) inlineVideo.currentTime = inlineSeek.valueAsNumber;
  updateInlineTime();
});
inlineSpeed.addEventListener("click", () => {
  const slow = inlineVideo.playbackRate !== .5;
  inlineVideo.playbackRate = slow ? .5 : 1;
  inlineSpeed.setAttribute("aria-pressed", String(slow));
  put("inline-speed", slow ? "原速" : "半速");
  if (inlineVideo.paused && inlineVideo.src) resumeInline();
});

// Replay a short excerpt from the saved Composer v2 result as a simple pad diagram.
const phraseData = byId("chromai-phrase").textContent.trim();
const phrase = phraseData.startsWith("[") ? JSON.parse(phraseData) : [];
const composerTabs = buttons("[data-chromai-step]");
const composerPanels = buttons("[data-chromai-panel]");
const phraseBoard = byId("chromai-board").getContext("2d");
const phrasePosition = byId("chromai-position");
const phrasePlay = byId("chromai-play");
const phraseStart = Number(phrasePosition.min);
const phraseEnd = Number(phrasePosition.max);
const pads = Array.from({ length: 8 }, (_, index) => {
  const angle = -Math.PI * 3 / 8 + index * Math.PI / 4;
  return { x: 320 + 137 * Math.cos(angle), y: 218 + 137 * Math.sin(angle) };
});
const noteColors = { tap: "#efa5b7", hold: "#f4cb72", slide: "#93baff" };
let phraseTime = phraseStart;
let phraseFrame = 0;
let phraseOrigin;

function shapeCircle(x, y, radius, color) {
  phraseBoard.beginPath();
  phraseBoard.arc(x, y, radius, 0, Math.PI * 2);
  phraseBoard.fillStyle = color;
  phraseBoard.fill();
}

function boardLabel(text, x, y, font, color) {
  phraseBoard.fillStyle = color;
  phraseBoard.font = font;
  phraseBoard.textAlign = "center";
  phraseBoard.textBaseline = "middle";
  phraseBoard.fillText(text, x, y);
}

function phraseActionsAt(time, notes = phrase) {
  // A tap lights only for the most recent onset. Notes sharing that exact
  // onset still light together, while holds and slides have their own end time.
  const last = notes.findLast(note => note.time <= time);
  const onsets = last && time - last.time < .2 ? notes.filter(note => note.time === last.time) : [];
  const sustained = notes.filter(note => note.time <= time && time < note.end);
  return {
    taps: onsets.filter(note => note.kind === "tap"),
    holds: sustained.filter(note => note.kind === "hold"),
    slides: sustained.filter(note => note.kind === "slide"),
    starts: onsets.filter(note => note.kind === "slide")
  };
}

function drawPhrase() {
  if (!phraseBoard) return;
  const board = phraseBoard;
  board.clearRect(0, 0, 640, 440);
  shapeCircle(320, 218, 109, "#19263f");
  const { taps, holds, slides, starts } = phraseActionsAt(phraseTime);
  const destinations = new Set(slides.map(note => note.destination));
  const hits = new Map([...starts, ...holds, ...taps].map(note => [note.key, noteColors[note.kind]]));
  const movingPoints = [];
  slides.forEach(note => {
    const head = pads[note.key - 1];
    const end = pads[note.destination - 1];
    board.strokeStyle = noteColors.slide;
    board.lineWidth = 4;
    board.setLineDash([6, 8]);
    board.beginPath();
    board.moveTo(head.x, head.y);
    board.lineTo(end.x, end.y);
    board.stroke();
    board.setLineDash([]);
    if (phraseTime >= note.trace) {
      const progress = (phraseTime - note.trace) / (note.end - note.trace);
      movingPoints.push({ x: head.x + (end.x - head.x) * progress, y: head.y + (end.y - head.y) * progress });
    }
  });
  pads.forEach(({ x, y }, index) => {
    const key = index + 1;
    const color = hits.get(key);
    shapeCircle(x, y, 27, color || "#26354f");
    if (destinations.has(key)) {
      board.strokeStyle = noteColors.slide;
      board.lineWidth = 2.5;
      board.stroke();
    }
    boardLabel(key, x, y + 1, "bold 22px Arial", color ? "#141e31" : "#d6def2");
  });
  movingPoints.forEach(({ x, y }) => shapeCircle(x, y, 6, noteColors.slide));
  const lines = [];
  if (taps.length) lines.push({ text: (taps.length > 1 ? "同时点 " : "点击 ") + taps.map(note => note.key).join("、") + " 号键", color: noteColors.tap });
  slides.forEach(note => {
    const text = phraseTime < note.trace ? "在 " + note.key + " 号键起手" : "从 " + note.key + " 滑向 " + note.destination + " 号键";
    lines.push({ text, color: noteColors.slide });
  });
  if (holds.length) lines.push({ text: "长按 " + holds.map(note => note.key).join("、") + " 号键", color: noteColors.hold });
  if (!lines.length) lines.push({ text: "等待下一次按键", color: "#d6def2" });
  lines.forEach(({ text, color }, index) => {
    const y = 218 + (index - (lines.length - 1) / 2) * 34;
    boardLabel(text, 320, y, '600 23px "Microsoft YaHei", sans-serif', color);
  });
  [
    ["点击", 205, noteColors.tap], ["长按", 320, noteColors.hold], ["滑动", 435, noteColors.slide]
  ].forEach(([label, x, color]) => {
    shapeCircle(x - 31, 408, 6, color);
    boardLabel(label, x + 4, 409, '18px "Microsoft YaHei", sans-serif', "#d6def2");
  });
}

function seekPhrase(time) {
  phraseTime = time;
  phrasePosition.value = time;
  put("chromai-time", time.toFixed(2) + " 秒");
  drawPhrase();
}
function pausePhrase() {
  cancelAnimationFrame(phraseFrame);
  phraseFrame = 0;
  phraseOrigin = undefined;
  phrasePlay.textContent = phraseTime >= phraseEnd ? "重播片段" : "播放片段";
}
function advancePhrase(now) {
  if (phraseOrigin === undefined) phraseOrigin = now - (phraseTime - phraseStart) * 1000;
  seekPhrase(Math.min(phraseEnd, phraseStart + (now - phraseOrigin) / 1000));
  if (phraseTime >= phraseEnd) pausePhrase();
  else phraseFrame = requestAnimationFrame(advancePhrase);
}
phrasePlay.addEventListener("click", () => {
  if (phraseFrame) return pausePhrase();
  if (phraseTime >= phraseEnd) seekPhrase(phraseStart);
  phrasePlay.textContent = "暂停";
  phraseFrame = requestAnimationFrame(advancePhrase);
});
phrasePosition.addEventListener("input", () => {
  phraseOrigin = undefined;
  seekPhrase(phrasePosition.valueAsNumber);
});

function selectComposerStep(step) {
  const previous = composerTabs.findIndex(tab => tab.getAttribute("aria-pressed") === "true");
  const index = composerTabs.findIndex(tab => tab.dataset.chromaiStep === step);
  if (index === previous) return;
  pausePhrase();
  selectButton(composerTabs, composerTabs[index]);
  // Keep each panel's existing capture link and its shared zoom behavior.
  // Focus the associated tab before hiding a panel containing the action button.
  composerTabs[index].focus({ preventScroll: true });
  switchPanel(document.querySelector(".chromai-stage"), Math.sign(index - previous), () => {
    composerPanels.forEach(panel => { panel.hidden = panel.dataset.chromaiPanel !== step; });
    if (step === "play") drawPhrase();
  });
}
composerTabs.forEach(tab => tab.addEventListener("click", () => selectComposerStep(tab.dataset.chromaiStep)));
buttons("[data-chromai-next]").forEach(button => button.addEventListener("click", () => {
  selectComposerStep(button.dataset.chromaiNext);
}));
buttons("[data-phrase-time]").forEach(button => button.addEventListener("click", () => {
  seekPhrase(Number(button.dataset.phraseTime) + .001);
  selectComposerStep("play");
}));
window.addEventListener("hashchange", pausePhrase);
drawPhrase();

showRoute();
document.documentElement.classList.add("ready");
window.addEventListener("hashchange", showRoute);

// This conversation runs entirely in the browser. QR payloads contain only demo text.
const demoCodes = ["wechat-demo-1", "wechat-demo-2", "wechat-demo-3"];
const coinPrice = 26; // cents
const chat = byId("chat-demo");
const photo = byId("chat-photo");
const choices = byId("chat-choices");
const amountForm = byId("chat-amount");
const countInput = byId("coin-count");
const chatButtons = buttons("[data-chat]");
const priceText = cents => (cents / 100).toFixed(2);
let chatMode = "coin";
let chatTimer;
let automatic = false;
let phase;
let total;
let ticker;
let acceptAt;
let deadline;
let validUntil;
let qrCard;
let codeIndex = 0;
const countdown = byId("chat-clock");

function appendMessage(text, user = false) {
  const row = text === photo ? photo : document.createElement("div");
  if (row === photo) {
    photo.hidden = false;
  } else {
    row.className = user ? "message user" : "message";
    if (typeof text === "string") {
      const bubble = document.createElement("div");
      bubble.className = user ? "bubble user" : "bubble";
      bubble.textContent = text;
      row.append(bubble);
    } else {
      row.append(text);
    }
  }
  chat.append(row);
  if (!reduceMotion.matches && row.animate && chat.offsetWidth) {
    row.animate([{ opacity: 0, transform: "translateY(7px)" }, { opacity: 1, transform: "translateY(0)" }],
                { duration: 205, easing: "ease-out" });
  }
  chat.scrollTo({ top: chat.scrollHeight, behavior: reduceMotion.matches ? "instant" : "smooth" });
}

function clearComposer(hint = "") {
  choices.parentElement.classList.remove("ready-to-send");
  choices.replaceChildren();
  amountForm.hidden = true;
  countInput.removeAttribute("aria-invalid");
  put("chat-hint", hint);
}

function option(label, action, id = "") {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "button small" + (choices.childElementCount ? "" : " primary");
  if (id) button.id = id;
  button.textContent = label;
  button.addEventListener("click", action);
  choices.append(button);
  return button;
}

// Only one reply or automatic user action is pending at a time.
function waitForChat(action, delay, hint) {
  clearTimeout(chatTimer);
  clearComposer(hint);
  chatTimer = setTimeout(() => {
    clearComposer();
    action();
  }, delay);
}

function exchange(request, reply, next) {
  // On small screens make room for the full conversation before the first reply.
  // Subsequent messages scroll the log only, so the page stays under user control.
  if (byId("chat-reset").hidden) {
    const room = parseFloat(getComputedStyle(chat).maxHeight);
    const overflow = chat.getBoundingClientRect().top + room + 90 - window.innerHeight;
    const available = chat.closest(".demo").getBoundingClientRect().top - 12;
    if (overflow + 88 > 0 && available > 0) {
      window.scrollBy({ top: Math.min(overflow + 100, available), behavior: reduceMotion.matches ? "instant" : "smooth" });
    }
  }
  byId("chat-reset").hidden = false;
  appendMessage(request, true);
  waitForChat(() => {
    appendMessage(reply);
    next();
  }, 600, "Ai咔玛正在回复…");
}

function commandBox(placeholder, value = "") {
  countInput.placeholder = placeholder;
  countInput.value = value;
  amountForm.hidden = false;
}

function stopChatTimers() {
  clearTimeout(chatTimer);
  clearTimeout(ticker);
  countdown.hidden = true;
}

function resetChat() {
  stopChatTimers();
  phase = "start";
  automatic = false;
  qrCard = null;
  byId("chat-reset").hidden = true;
  clearComposer();
  photo.hidden = true;
  chat.replaceChildren(photo);
  if (chatMode === "coin") {
    const intro = document.createElement("div");
    intro.className = "chat-intro";
    intro.innerHTML = "<strong>在取币机前，试着发一条群消息</strong><p>输入币数加 b，例如 16b 代表买 16 枚币。也可以点自动演示，看完整流程。</p>";
    chat.append(intro);
    commandBox("例如 20b", "16b");
    choices.parentElement.classList.add("ready-to-send");
    option("自动演示", () => startCoin(true), "chat-auto").classList.remove("primary");
  } else {
    appendMessage("想避开高峰？可以查打卡人数。");
    option("查询到店人数", () => exchange("哪个时段人少一点？", photo, () => {
      byId("chat-reset").hidden = true;
      option("重新演示", resetChat, "chat-send");
    }), "chat-send");
  }
}

function finishChat(message, label) {
  phase = "done";
  stopChatTimers();
  clearComposer();
  if (qrCard) qrCard.dataset.state = label;
  appendMessage(message);
  byId("chat-reset").hidden = true;
  option("重新体验", resetChat);
  option("自动演示", () => { resetChat(); startCoin(true); }, "chat-auto");
}

function inputError(message) {
  countInput.setAttribute("aria-invalid", "true");
  put("chat-hint", message);
  countInput.focus({ preventScroll: true });
}

function coinNotice() {
  const notice = document.createElement("div");
  notice.className = "bubble notice";
  const title = document.createElement("strong");
  title.textContent = "Ai咔玛：取币须知";
  const quote = document.createElement("span");
  quote.className = "quote";
  quote.textContent = "@玩家  你需要支付 " + total + " 大米（平均每币 " + priceText(coinPrice) + " 大米）。\n6 秒后开始识别支付。";
  notice.append(title, [
    "买币前请先到自助取币机前等待。",
    "请给机器人转账，红包交易无效。",
    "二维码图片有效期为 15 秒，请及时扫描，避免被他人使用。",
    "无法取币时，请尽快联系开发者（群主）人工处理。",
    "支付时间为 60 秒。不买了或想换个数量，请发送 取消 / 不买了 / 算了。",
    "注：每次取币均会强制弹出这个硬控你10秒哈哈哈哈"
  ].join("\n"), quote);
  return notice;
}

function startCoin(auto) {
  if (phase !== "start") return;
  const keyword = countInput.value.trim().toLowerCase();
  const count = Number(keyword.slice(0, -1));
  if (!/^[1-9]\d*b$/.test(keyword) || !Number.isSafeInteger(count * coinPrice)) {
    return inputError("请发送正整数加 b，例如 20b。");
  }
  total = priceText(count * coinPrice);
  automatic = auto;
  phase = "notice";
  chat.querySelector(".chat-intro")?.remove();
  exchange(keyword, coinNotice(), () => {
    phase = "payment";
    const now = Date.now();
    acceptAt = now + 6000;
    deadline = now + 60000;
    if (!automatic) {
      option("模拟转账 ¥" + total, transfer, "chat-pay").disabled = true;
      option("取消", () => cancelPayment("取消"));
      commandBox("取消 / 不买了 / 算了");
    }
    startClock();
  });
}

// Absolute deadlines keep the countdown accurate even after a backgrounded tab resumes.
function startClock() {
  clearTimeout(ticker);
  countdown.hidden = false;
  tick();
}

function tick() {
  const now = Date.now();
  const remaining = Math.ceil((deadline - now) / 1000);
  if (remaining <= 0) {
    if (phase === "payment") finishChat("Ai咔玛：@玩家  支付已超时，本次取币已取消。");
    else finishChat("Ai咔玛：@玩家  超过60秒未检测到关键词，程序退出。", "已结束");
    return;
  }
  const prefix = automatic ? "自动演示 · " : "";
  if (phase === "payment") {
    const wait = Math.ceil((acceptAt - now) / 1000);
    if (wait <= 0 && automatic) return transfer();
    if (!automatic) byId("chat-pay").disabled = wait > 0;
    countdown.textContent = prefix + (wait > 0 ? wait + " 秒后识别转账" : "可模拟转账") + " · 支付剩余 " + remaining + " 秒";
  } else if (qrCard) {
    const seconds = Math.ceil((validUntil - now) / 1000);
    if (seconds <= 0 && !qrCard.dataset.state) qrCard.dataset.state = "已过期";
    countdown.textContent = prefix + (seconds > 0 ? "取币码剩余 " + seconds + " 秒" : "码已过期，请发 karma") +
      " · 会话剩余 " + remaining + " 秒";
  }
  // A replacement QR starts on its own second boundary. Keep the original
  // session deadline even when it falls between two QR countdown updates.
  const nextSecond = end => (end - now) % 1000 || 1000;
  const secondary = phase === "payment" ? acceptAt : validUntil;
  const delay = Math.min(nextSecond(deadline), secondary > now ? nextSecond(secondary) : 1000);
  ticker = setTimeout(tick, delay);
}

function cancelPayment(word) {
  if (phase !== "payment") return;
  if (Date.now() >= deadline) return tick();
  stopChatTimers();
  phase = "cancel";
  appendMessage(word, true);
  waitForChat(() => finishChat("Ai咔玛：已取消本次取币。"), 520, "Ai咔玛正在回复…");
}

function transfer() {
  const now = Date.now();
  if (phase !== "payment" || now < acceptAt) return;
  if (now >= deadline) return tick();
  stopChatTimers();
  phase = "verifying";
  const card = document.createElement("div");
  card.className = "transfer";
  card.innerHTML = '<div class="transfer-detail"><div>向Ai咔玛转账 ¥<span></span><small>待接收</small></div></div><small>微信转账 · 模拟</small>';
  card.querySelector("span").textContent = total;
  appendMessage(card, true);
  waitForChat(() => {
    card.classList.add("accepted");
    card.querySelector("small").textContent = "已被接收";
    appendMessage("Ai咔玛：识别到金额：" + total + "，时间验证通过");
    waitForChat(issueCode, 650, "正在发送取币码…");
  }, 850, "正在核验转账金额和时间…");
}

function issueCode() {
  if (qrCard && Date.now() >= deadline) return tick();
  if (!qrCard) deadline = Date.now() + 60000;
  else qrCard.dataset.state = "已换码";
  validUntil = Date.now() + 15000;
  qrCard = document.createElement("div");
  qrCard.className = "qr-demo";
  const image = new Image();
  image.alt = "演示二维码，仅包含示例文字，不能用于取币或支付";
  updateImage(image, demoCodes[codeIndex++ % demoCodes.length]);
  qrCard.append(image);
  appendMessage(qrCard);
  phase = "code";
  startClock();
  waitForChat(() => {
    appendMessage("Ai咔玛：请尽快扫码。二维码过期或截图不正确，请发 karma 重新获取。取币成功请发 mar 确认，60 秒后会话自动结束。");
    phase = "scan";
    if (automatic) {
      waitForChat(() => scanCommand("mar"), 2600, "模拟扫码取币中…");
    } else {
      option("取币成功 · mar", () => scanCommand("mar"), "chat-mar");
      option("换码 · karma", () => scanCommand("karma"), "chat-karma");
      commandBox("输入 karma 或 mar");
    }
  }, 650, "");
}

function scanCommand(word) {
  if (phase !== "scan") return;
  if (Date.now() >= deadline) return tick();
  if (word !== "karma" && word !== "mar") return inputError("发送 karma 换码，或在取币成功后发送 mar。");
  appendMessage(word, true);
  if (word === "karma") {
    phase = "refresh";
    waitForChat(issueCode, 650, "Ai咔玛正在重新截图…");
  } else {
    phase = "confirm";
    stopChatTimers();
    waitForChat(() => finishChat("Ai咔玛：@玩家  已确认取币，交易完毕。", "已确认"), 550, "Ai咔玛正在回复…");
  }
}

amountForm.addEventListener("submit", event => {
  event.preventDefault();
  if (amountForm.hidden) return;
  const word = countInput.value.trim().toLowerCase();
  if (phase === "start") return startCoin(false);
  if (phase === "payment") {
    if (["取消", "不买了", "算了"].includes(word)) return cancelPayment(word);
    return inputError("请使用模拟转账，或发送「取消」「不买了」「算了」。");
  }
  if (phase === "scan") scanCommand(word);
});
countInput.addEventListener("input", () => {
  countInput.removeAttribute("aria-invalid");
  put("chat-hint", "");
});
chatButtons.forEach(button => button.addEventListener("click", () => {
  if (button.dataset.chat === chatMode) return;
  selectButton(chatButtons, button);
  chatMode = button.dataset.chat;
  resetChat();
}));
byId("chat-reset").addEventListener("click", resetChat);
window.addEventListener("hashchange", () => {
  if (location.hash !== "#wechat") resetChat();
});
resetChat();

// Receipt workflow: generated receipt samples and a local aggregation demo.
const receipts = [
  { title:"零售票据", lines:[["日用品","¥ 18.50"],["食品","¥ 36.00"]], amount:5450 },
  { title:"餐饮票据", lines:[["餐费","¥ 68.00"],["饮品","¥ 12.00"]], amount:8000 },
  { title:"交通票据", lines:[["基础运费","¥ 18.00"],["其他费用","¥ 4.60"]], amount:2260 }
];
let receiptIndex = 0;
const processed = new Set();
const yuan = (cents) => "¥ " + (cents/100).toFixed(2);
function renderReceipt() {
  const sample = receipts[receiptIndex];
  const paper = byId("receipt-paper");
  paper.replaceChildren();
  const title = document.createElement("h3");
  title.textContent = sample.title + "（示例）";
  paper.append(title);
  function line(label,value,css="line"){
    const el = document.createElement("div");
    el.className = css;
    const left = document.createElement("span");
    left.textContent = label;
    const right = document.createElement("span");
    right.textContent = value;
    el.append(left,right);
    paper.append(el);
  }
  sample.lines.forEach(([label,value])=>line(label,value));
  line("合计",yuan(sample.amount),"line total");
  const isProcessed = processed.has(receiptIndex);
  put("receipt-class", isProcessed ? sample.title : "等待识别");
  put("receipt-amount", isProcessed ? yuan(sample.amount) : "—");
  put("receipt-total", yuan([...processed].reduce((sum,index)=>sum+receipts[index].amount,0)));
  byId("receipt-run").disabled = isProcessed;
  put("receipt-message", isProcessed ? "这张票据已计入汇总，可以切换到下一张。" : "切换样张并点击“识别并汇总”，查看分类结果和累计金额。");
}
byId("receipt-next").addEventListener("click", () => {
  receiptIndex = (receiptIndex + 1) % receipts.length;
  byId("receipt-run").disabled = true;
  switchPanel(byId("receipt-paper"), 1, renderReceipt);
});
byId("receipt-run").addEventListener("click", () => { processed.add(receiptIndex); renderReceipt(); });
byId("receipt-reset").addEventListener("click", () => { processed.clear(); receiptIndex=0; renderReceipt(); });
renderReceipt();
