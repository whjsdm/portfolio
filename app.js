const buttons = (selector) => [...document.querySelectorAll(selector)];
const byId = (id) => document.getElementById(id);
const put = (id, content) => { byId(id).textContent = content; };

function selectButton(group, selected) {
  group.forEach(button => {
    const active = button === selected;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

// Karmapp: screenshots from the project's existing presentation assets.
const gallery = {
  analysis: ["assets/karmapp-analysis.webp", "能力雷达分析页面", "从各类技巧的能力分布中识别练习方向。"],
  recommend: ["assets/karmapp-recommend.webp", "练习推荐页面", "根据目标成绩与当前表现，获取辅助选曲建议。"],
  home: ["assets/karmapp-home.webp", "Karmapp 实际启动界面", "已上线产品的启动界面。"]
};
const galleryButtons = buttons("[data-gallery]");
galleryButtons.forEach(button => button.addEventListener("click", () => {
  selectButton(galleryButtons, button);
  const [src, alt, caption] = gallery[button.dataset.gallery];
  const image = byId("karmapp-image");
  image.src = src;
  image.alt = alt;
  put("karmapp-caption", caption);
}));

// The following galleries switch screenshots captured from the original project interfaces.
const bpShots = {
  recharge: ["Karmabp 实际充值组件", "选择预设充值金额，或输入自定义金额。"],
  select: ["Karmabp 实际机厅选择组件", "选择目标机厅，查看对应的币价。"],
  amount: ["Karmabp 实际选币数量组件", "根据余额与币价选择所需币数。"],
  confirm: ["Karmabp 实际订单确认组件", "确认机厅、币价、数量和金额等订单信息。"],
  queue: ["Karmabp 实际出币排队组件", "显示取币队列位置、预计等待时间和退出入口。"]
};
const bpButtons = buttons("[data-bp-shot]");
bpButtons.forEach(button => button.addEventListener("click", () => {
  selectButton(bpButtons, button);
  const key = button.dataset.bpShot;
  const src = "assets/karmabp-" + key + ".webp";
  const [alt, caption] = bpShots[key];
  const image = byId("bp-image");
  image.src = src;
  image.alt = alt;
  byId("bp-full").href = src;
  byId("bp-full").setAttribute("aria-label", "打开" + alt);
  byId("bp-detail").href = src;
  put("bp-caption", caption);
}));

const reviewShots = {
  review: ["assets/handreview-actual-review.webp", "实际手元复盘工作台的同步回放和人工标记", "原片与 Canvas 谱面同步至 f60，人工标记该帧后读取候选音符的局部光效。"],
  calibration: ["assets/handreview-calibration.webp", "实际手元复盘工具的八点校准界面", "标记八个判定点，确认透视校正及谱面和原片时间轴的对应。"]
};
const reviewButtons = buttons("[data-review-shot]");
reviewButtons.forEach(button => button.addEventListener("click", () => {
  selectButton(reviewButtons, button);
  const [src, alt, caption] = reviewShots[button.dataset.reviewShot];
  const image = byId("review-image");
  image.src = src;
  image.alt = alt;
  byId("review-full").href = src;
  byId("review-detail").href = src;
  put("review-caption", caption);
}));

// WeChat service: sample request and response, with illustrative crowd counts.
let chatMode = "coin";
let sent = false;
const chatButtons = buttons("[data-chat]");
function bubble(message, kind) {
  const element = document.createElement("div");
  element.className = "bubble" + (kind === "user" ? " user" : "");
  element.textContent = message;
  return element;
}
function renderChat() {
  const chat = byId("chat-demo");
  chat.replaceChildren(bubble("机厅群内取币与咨询服务", "bot"));
  if (sent) {
    if (chatMode === "coin") {
      chat.append(bubble("今天怎么取币？", "user"), bubble("可以在群内发起取币咨询，按取币流程完成后到机厅取币。", "bot"));
    } else {
      chat.append(bubble("哪个时段人少一点？", "user"));
      const answer = bubble("示例打卡人数（供排队判断）", "bot");
      const bars = document.createElement("div");
      bars.className = "mini-bars";
      ["14:00","16:00","18:00"].forEach((hour,index) => {
        const n = [6,12,18][index];
        const bar = document.createElement("div");
        bar.className = "mini-bar";
        const time = document.createElement("span");
        time.textContent = hour;
        const track = document.createElement("div");
        track.className = "mini-track";
        const fill = document.createElement("span");
        fill.style.width = (n/18*100) + "%";
        track.append(fill);
        const label = document.createElement("span");
        label.textContent = String(n);
        bar.append(time,track,label);
        bars.append(bar);
      });
      answer.append(bars);
      chat.append(answer);
    }
  }
  put("chat-send", sent ? "重新演示" : "发送示例消息");
}
chatButtons.forEach(button => button.addEventListener("click", () => {
  selectButton(chatButtons, button);
  chatMode = button.dataset.chat;
  sent = false;
  renderChat();
}));
byId("chat-send").addEventListener("click", () => { sent = !sent; renderChat(); });
renderChat();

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
  const title = document.createElement("h5");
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
  put("receipt-message", isProcessed ? "当前样张已计入汇总。同一张样张不会重复计数。" : "样张与识别结果为演示数据，展示分类、OCR 提取和汇总的流程。");
}
byId("receipt-next").addEventListener("click", () => { receiptIndex=(receiptIndex+1)%receipts.length; renderReceipt(); });
byId("receipt-run").addEventListener("click", () => { processed.add(receiptIndex); renderReceipt(); });
byId("receipt-reset").addEventListener("click", () => { processed.clear(); receiptIndex=0; renderReceipt(); });
renderReceipt();
