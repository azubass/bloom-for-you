(() => {
const $ = id => document.getElementById(id);
const month = $('month'), grid = $('flowerGrid'), canvas = $('bouquetCanvas');
const ctx = canvas.getContext('2d');
const selected = new Map();
let nextFlowerInstanceId = 1;
const MAX_FLOWERS = 8;
let drawToken = 0;
let selectedTitle = '';
let currentPage = 1;
let selectedGroup = '';
let selectedSubcategory = '';
let selectedWrapping = '01';
let wrapperColor = 'IV';
let ribbonColor = 'IV';
let backgroundColor = '#F3E9D7';
const WRAP_COLORS = [
  {code:'IV',name:'アイボリー',hex:'#F3E9D7'},
  {code:'PK',name:'ピンク',hex:'#E8B9BD'},
  {code:'YE',name:'イエロー',hex:'#F0D47D'},
  {code:'BL',name:'水色',hex:'#AFCBD9'},
  {code:'SG',name:'セージ',hex:'#B8C4A3'},
  {code:'LV',name:'ラベンダー',hex:'#C2B5D3'},
  {code:'MO',name:'モカ',hex:'#C49A79'}
];
const DEFAULT_BACKGROUND_COLORS = WRAP_COLORS;
let currentDataUrl = '';
let drawReady = false;
let orderDrag = null;
let orderDragTimer = null;
let orderScrollbarTrack = null;
let orderScrollbarThumb = null;

// Event taxonomy follows the approved scene master PDF.
const EVENT_SUBCATEGORIES = {
  birthday: Array.from({length:12}, (_, i) => ({id:String(i), label:`${i+1}月`, description:`${i+1}月の誕生月の花`, icon:'🌷', enabled:true})),
  celebration: [
    ['結婚・出産祝い','💍'], ['入園・入学・卒業','🎓'], ['就職・昇進','💼'], ['長寿祝い','🎊'], ['開店・開業・周年祝い','🏬']
  ],
  seasonal: [['母の日','🌷'],['父の日','🌻'],['敬老の日','🍁'],['いい夫婦の日','❤️'],['クリスマス','🎄'],['お正月','🎍']],
  thanks: [['日頃の感謝','💐'],['お礼・お返し','🎁'],['送別・歓迎','👋']],
  cheer: [['試験・仕事の応援','📣'],['発表会・公演','🎭'],['快気祝い','🍀']]
};
const EVENT_GROUP_LABELS = {birthday:'誕生日', celebration:'お祝い', seasonal:'季節のイベント', thanks:'感謝・お礼', cheer:'応援・気遣い'};

for (let i = 0; i < 12; i++) {
  const option = document.createElement('option');
  option.value = i;
  option.textContent = `${i + 1}月`;
  month.appendChild(option);
}

const FLOWER_FILE_SLUGS = {"FL001": "fukujusou", "FL002": "roubai", "FL003": "snowdrop", "FL004": "cymbidium", "FL005": "stock", "FL006": "crocus", "FL007": "hepatica", "FL008": "freesia", "FL009": "marguerite", "FL010": "anemone", "FL011": "violet", "FL012": "primula", "FL013": "mimosa", "FL014": "chamomile", "FL015": "tulip", "FL016": "ranunculus", "FL017": "forget_me_not", "FL018": "nanohana", "FL019": "hyacinth", "FL020": "muscari", "FL021": "hananira", "FL022": "sakura", "FL023": "alstroemeria", "FL024": "kasumisou", "FL025": "hanamizuki", "FL026": "fuji", "FL027": "nemophila", "FL028": "scilla", "FL029": "suzuran", "FL030": "carnation", "FL031": "shakuyaku", "FL032": "iris", "FL033": "clematis", "FL034": "odamaki", "FL035": "hagoromojasmine", "FL036": "rose", "FL037": "hydrangea", "FL038": "lily", "FL039": "lisianthus", "FL040": "delphinium", "FL041": "gardenia", "FL042": "blue_star", "FL043": "sunflower", "FL044": "lotus", "FL045": "morning_glory", "FL046": "lavender", "FL047": "hibiscus", "FL048": "sandersonia", "FL049": "globe_thistle", "FL050": "dahlia", "FL051": "gladiolus", "FL052": "anthurium", "FL053": "rudbeckia", "FL054": "cockscomb", "FL055": "curcuma", "FL056": "trumpet_vine", "FL057": "gentian", "FL058": "cosmos", "FL059": "tatarian_aster", "FL060": "balloon_flower", "FL061": "balloon_vine", "FL062": "patrinia", "FL063": "bush_clover", "FL064": "kinmokusei", "FL065": "marigold", "FL066": "calendula", "FL067": "japanese_anemone", "FL068": "toad_lily", "FL069": "sanguisorba", "FL070": "saffron", "FL071": "tsubaki", "FL072": "sazanka", "FL073": "nerine", "FL074": "bouvardia", "FL075": "cattleya", "FL076": "kiku", "FL077": "senryo", "FL078": "poinsettia", "FL079": "christmas_rose", "FL080": "southern_yew", "FL081": "amaryllis", "FL082": "bird_of_paradise", "FL083": "cyclamen", "FL084": "nandina", "FL085": "gerbera", "FL086": "sweet_pea", "FL087": "calla", "FL088": "lilac", "FL089": "nemesia", "FL090": "astrantia", "FL091": "craspedia", "FL092": "waxflower", "FL093": "eucalyptus", "FL094": "ivy"};
function candidates(filename) {
  const clean = String(filename || '').split('/').pop();
  const stem = clean.replace(/(?:\.png)+$/i, '');
  return [...new Set([clean, `${clean}.PNG`, `${stem}.png`, `${stem}.PNG`, `${stem}.png.PNG`, `${stem}.PNG.PNG`])];
}
function flowerImageName(f) {
  const slug = FLOWER_FILE_SLUGS[f.masterId || f.id];
  if (slug) return `${f.masterId || f.id}_${slug}.png`;
  return f.file;
}
function flowerOrderImageCandidates(f) {
  const names = [flowerImageName(f), f.file];
  return [...new Set(names.filter(Boolean).flatMap(name => candidates(name)))];
}
function loadImage(filename) {
  return new Promise(resolve => {
    const list = candidates(filename);
    let index = 0;
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => { index += 1; if (index < list.length) img.src = list[index]; else resolve(null); };
    img.src = list[index];
  });
}
function renderSubcategories() {
  const container = $('eventSubcategories');
  const heading = $('subCategoryHeading');
  const items = EVENT_SUBCATEGORIES[selectedGroup] || [];
  heading.textContent = `${EVENT_GROUP_LABELS[selectedGroup] || 'イベント'}を選ぶ`;
  $('page2Next').disabled = true;
  if (!items.length) {
    container.innerHTML = '<p class="empty">先にイベントの大分類を選んでね。</p>';
    return;
  }
  container.innerHTML = '';
  items.forEach(item => {
    const isBirthday = selectedGroup === 'birthday';
    const id = isBirthday ? item.id : item[0];
    const label = isBirthday ? item.label : item[0];
    const icon = isBirthday ? item.icon : item[1];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'choice-card' + (isBirthday && selectedSubcategory === id ? ' selected' : '') + (!isBirthday ? ' disabled' : '') + (isBirthday ? ' month-choice' : '');
    button.disabled = !isBirthday;
    const iconEl = document.createElement('span'); iconEl.className = 'choice-icon'; iconEl.textContent = icon;
    const title = document.createElement('strong'); title.textContent = label;
    const desc = document.createElement('small'); desc.textContent = isBirthday ? item.description : `${label}の花束（準備中）`;
    if (isBirthday) { button.append(title); } else { button.append(iconEl, title, desc); }
    if (!isBirthday) { const badge = document.createElement('em'); badge.textContent = '準備中'; button.append(badge); }
    if (isBirthday) button.addEventListener('click', () => {
      selectedSubcategory = id;
      month.value = id;
      $('selectedBirthMonth').textContent = `選択した誕生月：${Number(id)+1}月`;
      [...container.querySelectorAll('[data-birthday-month]')].forEach(b => b.classList.toggle('selected', b.dataset.birthdayMonth === id));
      $('page2Next').disabled = false;
      renderGrid(); updateFlowerState();
    });
    if (isBirthday) button.dataset.birthdayMonth = id;
    container.append(button);
  });
}

function renderGrid() {
  if (month.value === '') { grid.innerHTML = '<p class="empty">まずは誕生月を選んでね。</p>'; return; }
  const m = Number(month.value);
  const monthFlowers = FLOWER_DATA.months[m].map(f => ({...f, masterId:f.id, birthday:false}));
  const birthdayMaster = [...FLOWER_DATA.birthday, {id:'FL024', name:'カスミソウ', meaning:'無垢の愛・感謝', file:'FL024_kasumisou.png'}];
  const birthdayFlowers = birthdayMaster.filter(f => !monthFlowers.some(mf => mf.masterId === f.id)).map(f => ({...f, masterId:f.id, birthday:true}));
  const list = [...monthFlowers, ...birthdayFlowers];
  const total = selected.size;
  grid.innerHTML = '';
  list.forEach(f => {
    const count = [...selected.values()].filter(item => item.id === f.id).length;
    // Keep the existing flower-card appearance. A div is used because real +/− buttons
    // cannot validly be nested inside the original outer button.
    const card = document.createElement('div');
    card.className = 'flower-card' + (count ? ' selected' : '');
    card.setAttribute('role', 'group');
    card.setAttribute('aria-label', `${f.name}、${count}個選択中`);
    const img = document.createElement('img'); img.alt = f.name; img.loading = 'lazy';
    const imageList = candidates(flowerImageName(f)); let imageIndex = 0;
    img.onerror = () => { imageIndex += 1; if (imageIndex < imageList.length) img.src = imageList[imageIndex]; else img.style.display = 'none'; };
    img.src = imageList[imageIndex];
    const name = document.createElement('strong'); name.textContent = f.name;
    const meaning = document.createElement('small'); meaning.textContent = `花言葉：${f.meaning || '—'}`;
    const controls = document.createElement('div'); controls.className = 'flower-quantity';
    const minus = document.createElement('button'); minus.type = 'button'; minus.className = 'quantity-btn'; minus.textContent = '−';
    minus.disabled = count === 0; minus.setAttribute('aria-label', `${f.name}を1個減らす`);
    minus.addEventListener('click', event => { event.stopPropagation(); removeFlower(f.id); });
    const amount = document.createElement('span'); amount.className = 'quantity-count'; amount.textContent = `×${count}`;
    const plus = document.createElement('button'); plus.type = 'button'; plus.className = 'quantity-btn'; plus.textContent = '＋';
    plus.disabled = total >= MAX_FLOWERS; plus.setAttribute('aria-label', `${f.name}を1個追加`);
    plus.addEventListener('click', event => { event.stopPropagation(); addFlower(f); });
    controls.append(minus, amount, plus);
    card.append(img, controls, name, meaning);
    card.addEventListener('click', () => addFlower(f));
    grid.append(card);
  });
}
function addFlower(flower) {
  if (selected.size >= MAX_FLOWERS) return;
  selected.set(`flower-${nextFlowerInstanceId++}`, flower);
  updateFlowerState();
  drawBouquet();
}
function removeFlower(flowerId) {
  const entry = [...selected.entries()].reverse().find(([, flower]) => flower.id === flowerId);
  if (!entry) return;
  selected.delete(entry[0]);
  updateFlowerState();
  drawBouquet();
}
function updateFlowerState() {
  $('selectedCount').textContent = `${selected.size} / ${MAX_FLOWERS} 個選択中`;
  $('page3Next').disabled = selected.size === 0;
  renderGrid();
  renderFlowerOrder();
}
const orderPreviewStyle = document.createElement('style');
orderPreviewStyle.textContent = '.order-name{display:none!important}';
document.head.appendChild(orderPreviewStyle);

function renderFlowerOrder() {
  const container = $('flowerOrderList');
  if (!container) return;
  container.innerHTML = '';
  const flowers = [...selected.entries()];
  if (!flowers.length) {
    container.innerHTML = '<span class="order-empty">選んだ花がここに表示されるよ。</span>';
    requestAnimationFrame(updateFlowerOrderScrollbar);
    return;
  }
  flowers.forEach(([instanceId, flower], index) => {
    const item = document.createElement('div');
    item.className = 'order-item';
    item.dataset.instanceId = instanceId;
    item.setAttribute('role', 'listitem');
    item.setAttribute('aria-label', `${index + 1}番目：${flower.name}`);
    const img = document.createElement('img');
    const imageCandidates = flowerOrderImageCandidates(flower);
    let candidateIndex = 0;
    img.onerror = () => {
      candidateIndex += 1;
      if (candidateIndex < imageCandidates.length) img.src = imageCandidates[candidateIndex];
      else img.classList.add('image-missing');
    };
    img.src = imageCandidates[candidateIndex];
    img.alt = '';
    const number = document.createElement('span'); number.className = 'order-number'; number.textContent = String(index + 1);
    item.append(img, number);
    container.append(item);
  });
  requestAnimationFrame(updateFlowerOrderScrollbar);
}
function updateFlowerOrderScrollbar() {
  const container = $('flowerOrderList');
  if (!container || !orderScrollbarTrack || !orderScrollbarThumb) return;
  const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
  const trackWidth = orderScrollbarTrack.clientWidth;
  // The bouquet-order section starts hidden on other pages. Do not hide the
  // custom bar just because its width is temporarily zero before page 6 opens.
  if (trackWidth <= 0) return;
  if (maxScroll <= 1) {
    orderScrollbarTrack.hidden = true;
    return;
  }
  orderScrollbarTrack.hidden = false;
  const thumbWidth = Math.max(28, trackWidth * container.clientWidth / container.scrollWidth);
  const maxThumbTravel = Math.max(0, trackWidth - thumbWidth);
  const ratio = container.scrollLeft / maxScroll;
  orderScrollbarThumb.style.width = `${thumbWidth}px`;
  orderScrollbarThumb.style.transform = `translateX(${maxThumbTravel * ratio}px)`;
}
function moveFlower(fromId, toId) {
  if (!fromId || !toId || fromId === toId) return;
  const entries = [...selected.entries()];
  const from = entries.findIndex(([id]) => id === fromId);
  const to = entries.findIndex(([id]) => id === toId);
  if (from < 0 || to < 0) return;
  const [entry] = entries.splice(from, 1);
  entries.splice(to, 0, entry);
  selected.clear(); entries.forEach(([id, flower]) => selected.set(id, flower));
  renderFlowerOrder();
  drawBouquet();
}
function setupFlowerOrderDrag() {
  const container = $('flowerOrderList');
  if (!container) return;
  if (!orderScrollbarTrack) {
    orderScrollbarTrack = document.createElement('div');
    orderScrollbarTrack.className = 'flower-order-scrollbar';
    orderScrollbarTrack.setAttribute('role', 'scrollbar');
    orderScrollbarTrack.setAttribute('aria-label', '花の並び順を横にスクロール');
    orderScrollbarTrack.setAttribute('aria-controls', 'flowerOrderList');
    orderScrollbarTrack.setAttribute('aria-orientation', 'horizontal');
    orderScrollbarThumb = document.createElement('div');
    orderScrollbarThumb.className = 'flower-order-scrollbar-thumb';
    orderScrollbarTrack.append(orderScrollbarThumb);
    container.insertAdjacentElement('afterend', orderScrollbarTrack);
    container.addEventListener('scroll', updateFlowerOrderScrollbar, { passive: true });
    window.addEventListener('resize', updateFlowerOrderScrollbar);
    if ('ResizeObserver' in window) {
      const orderResizeObserver = new ResizeObserver(() => updateFlowerOrderScrollbar());
      orderResizeObserver.observe(container);
      orderResizeObserver.observe(orderScrollbarTrack);
    }
    let pointerStartX = 0;
    let scrollStart = 0;
    let draggingThumb = false;
    orderScrollbarTrack.addEventListener('pointerdown', event => {
      if (orderScrollbarTrack.hidden) return;
      const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
      const thumbWidth = orderScrollbarThumb.getBoundingClientRect().width;
      const trackRect = orderScrollbarTrack.getBoundingClientRect();
      const thumbRect = orderScrollbarThumb.getBoundingClientRect();
      if (event.target === orderScrollbarThumb) {
        draggingThumb = true;
        pointerStartX = event.clientX;
        scrollStart = container.scrollLeft;
      } else {
        const clickRatio = Math.max(0, Math.min(1, (event.clientX - trackRect.left - thumbWidth / 2) / Math.max(1, trackRect.width - thumbWidth)));
        container.scrollLeft = clickRatio * maxScroll;
        updateFlowerOrderScrollbar();
        return;
      }
      orderScrollbarTrack.setPointerCapture(event.pointerId);
      event.preventDefault();
    });
    orderScrollbarTrack.addEventListener('pointermove', event => {
      if (!draggingThumb) return;
      const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
      const maxThumbTravel = Math.max(1, orderScrollbarTrack.clientWidth - orderScrollbarThumb.offsetWidth);
      const delta = event.clientX - pointerStartX;
      container.scrollLeft = scrollStart + delta / maxThumbTravel * maxScroll;
    });
    const stopThumbDrag = () => { draggingThumb = false; };
    orderScrollbarTrack.addEventListener('pointerup', stopThumbDrag);
    orderScrollbarTrack.addEventListener('pointercancel', stopThumbDrag);
  }
  container.addEventListener('pointerdown', event => {
    const item = event.target.closest('.order-item');
    if (!item) return;
    const pointerId = event.pointerId;
    orderDragTimer = setTimeout(() => {
      orderDrag = { id: item.dataset.instanceId, pointerId, targetId: null };
      item.classList.add('dragging');
      if (navigator.vibrate) navigator.vibrate(25);
    }, 220);
  });
  container.addEventListener('pointermove', event => {
    if (!orderDrag || orderDrag.pointerId !== event.pointerId) return;
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('.order-item');
    container.querySelectorAll('.drop-target').forEach(el => el.classList.remove('drop-target'));
    if (target && target.dataset.instanceId !== orderDrag.id) {
      orderDrag.targetId = target.dataset.instanceId;
      target.classList.add('drop-target');
    } else if (!target) {
      orderDrag.targetId = null;
    }
  });
  const finish = event => {
    clearTimeout(orderDragTimer); orderDragTimer = null;
    const drag = orderDrag;
    container.querySelectorAll('.dragging,.drop-target').forEach(el => el.classList.remove('dragging','drop-target'));
    orderDrag = null;
    if (drag && drag.targetId) moveFlower(drag.id, drag.targetId);
  };
  container.addEventListener('pointerup', finish);
  container.addEventListener('pointercancel', finish);
  container.addEventListener('contextmenu', event => { if (event.target.closest('.order-item')) event.preventDefault(); });
}
function drawImageContain(image, x, y, w, h) {
  if (!image) return;
  const scale = Math.min(w / image.width, h / image.height);
  const dw = image.width * scale, dh = image.height * scale;
  ctx.drawImage(image, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}
function wrapText(text, max) { const lines = []; while (text.length) { lines.push(text.slice(0, max)); text = text.slice(max); } return lines; }
// Return the visible (non-transparent) bounds of a flower image in its fixed render box.
// This lets the layout account for each flower's actual silhouette without scaling it down.
function getFlowerBounds(image, centerX, centerY) {
  const boxW = 340, boxH = 420;
  const scale = Math.min(boxW / image.width, boxH / image.height);
  const drawW = image.width * scale, drawH = image.height * scale;
  const drawX = centerX - drawW / 2, drawY = centerY - drawH / 2;
  let left = 0, top = 0, right = image.width, bottom = image.height;
  try {
    const probe = document.createElement('canvas');
    probe.width = image.width; probe.height = image.height;
    const probeCtx = probe.getContext('2d', { willReadFrequently: true });
    probeCtx.drawImage(image, 0, 0);
    const pixels = probeCtx.getImageData(0, 0, probe.width, probe.height).data;
    left = probe.width; top = probe.height; right = 0; bottom = 0;
    // Sample alpha at a small interval for speed; preserve a one-pixel safety margin.
    const step = Math.max(1, Math.floor(Math.max(probe.width, probe.height) / 180));
    for (let y = 0; y < probe.height; y += step) {
      for (let x = 0; x < probe.width; x += step) {
        if (pixels[(y * probe.width + x) * 4 + 3] > 12) {
          if (x < left) left = x; if (x > right) right = x;
          if (y < top) top = y; if (y > bottom) bottom = y;
        }
      }
    }
    if (right <= left || bottom <= top) { left = 0; top = 0; right = probe.width; bottom = probe.height; }
  } catch (_) {
    // If a browser blocks pixel inspection, use the full image rectangle as a safe fallback.
  }
  const sx = drawW / image.width, sy = drawH / image.height;
  return {
    left: drawX + left * sx, right: drawX + (right + 1) * sx,
    top: drawY + top * sy, bottom: drawY + (bottom + 1) * sy
  };
}

function baseFlowerSlots(count) {
  // Slot order is deliberately independent of the left-to-right order.
  // The first selected instance remains the foreground flower when rendered.
  const layouts = {
    1: [[500,455]],
    2: [[410,455],[590,455]],
    3: [[500,465],[315,405],[685,405]],
    4: [[500,475],[335,390],[665,390],[500,285]],
    5: [[500,485],[315,430],[685,430],[390,305],[610,305]],
    6: [[500,500],[350,430],[650,430],[280,300],[500,300],[720,300]],
    // 7 flowers: back row 4, middle row 2, foreground row 1.
    // Index 0 is drawn last (front); indices 1-2 are middle; indices 3-6 are back.
    7: [[500,520],[390,405],[610,405],[250,275],[415,275],[585,275],[750,275]],
    8: [[500,510],[300,455],[700,455],[390,355],[610,355],[245,260],[500,260],[755,260]]
  };
  return (layouts[count] || layouts[1]).map(([x,y]) => ({ x, y }));
}

function adjustFlowerPositions(images) {
  const slots = baseFlowerSlots(images.length);
  const bounds = images.map((img, i) => getFlowerBounds(img, slots[i].x, slots[i].y));
  const movedX = images.map(() => 0);
  const movedY = images.map(() => 0);
  const gap = 20;
  // Use the real transparent silhouette bounds to make small, balanced corrections.
  // Overlap is allowed when necessary: the goal is a natural bouquet, not isolated stickers.
  for (let pass = 0; pass < 10; pass++) {
    let changed = false;
    for (let i = 0; i < bounds.length; i++) {
      for (let j = i + 1; j < bounds.length; j++) {
        const a = bounds[i], b = bounds[j];
        const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (overlapX <= 0 || overlapY <= 0) continue;
        const direction = slots[j].x >= slots[i].x ? 1 : -1;
        const step = Math.min(8, Math.max(2, overlapX * 0.035));
        const canMoveA = movedX[i] < 42 && a.left - direction * step >= 88 && a.right - direction * step <= 912;
        const canMoveB = movedX[j] < 42 && b.left + direction * step >= 88 && b.right + direction * step <= 912;
        if (canMoveA && canMoveB) {
          slots[i].x -= direction * step; slots[j].x += direction * step;
          a.left -= direction * step; a.right -= direction * step;
          b.left += direction * step; b.right += direction * step;
          movedX[i] += step; movedX[j] += step; changed = true;
        } else if (canMoveB) {
          slots[j].x += direction * step;
          b.left += direction * step; b.right += direction * step;
          movedX[j] += step; changed = true;
        } else if (canMoveA) {
          slots[i].x -= direction * step;
          a.left -= direction * step; a.right -= direction * step;
          movedX[i] += step; changed = true;
        } else if (movedY[j] < 42) {
          const lift = Math.min(7, Math.max(2, overlapY * 0.025));
          slots[j].y -= lift; b.top -= lift; b.bottom -= lift;
          movedY[j] += lift; changed = true;
        }
      }
    }
    if (!changed) break;
  }
  // Keep every visible flower pixel within the wrapping's left/right bounds.
  bounds.forEach((b, i) => {
    let shift = 0;
    if (b.left < 88) shift = 88 - b.left;
    if (b.right + shift > 912) shift += 912 - (b.right + shift);
    if (shift) slots[i].x += shift;
  });
  return slots;
}


function wrapperFile(side, color) { return `WP01-${side}-${color}.png`; }
function ribbonFile(color) { return `RB01-${color}.png`; }
function renderColorSwatches(containerId, selectedValue, onSelect, isBackground=false) {
  const container = $(containerId);
  if (!container) return;
  container.innerHTML = '';
  WRAP_COLORS.forEach(color => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'color-swatch' + (selectedValue === (isBackground ? color.hex : color.code) ? ' selected' : '');
    button.style.setProperty('--swatch-color', color.hex);
    button.setAttribute('aria-label', color.name);
    button.setAttribute('aria-pressed', selectedValue === (isBackground ? color.hex : color.code) ? 'true' : 'false');
    button.title = color.name;
    button.innerHTML = '<span class="swatch-check" aria-hidden="true">✓</span><small>' + color.name + '</small>';
    button.addEventListener('click', () => onSelect(isBackground ? color.hex : color.code));
    container.append(button);
  });
}
function updateWrappingPreview() {
  const back = $('wrapPreviewBack'), front = $('wrapPreviewFront'), ribbon = $('wrapPreviewRibbon');
  if (back) back.src = wrapperFile('B', wrapperColor);
  if (front) front.src = wrapperFile('F', wrapperColor);
  if (ribbon) ribbon.src = ribbonFile(ribbonColor);
}
function setupWrappingControls() {
  renderColorSwatches('wrapperColors', wrapperColor, value => {
    wrapperColor = value; updateWrappingPreview(); if (currentPage === 6) drawBouquet();
    document.querySelectorAll('#wrapperColors .color-swatch').forEach(b => b.classList.toggle('selected', b.getAttribute('aria-label') === WRAP_COLORS.find(c=>c.code===wrapperColor).name));
  });
  renderColorSwatches('ribbonColors', ribbonColor, value => {
    ribbonColor = value; updateWrappingPreview(); if (currentPage === 6) drawBouquet();
    document.querySelectorAll('#ribbonColors .color-swatch').forEach(b => b.classList.toggle('selected', b.getAttribute('aria-label') === WRAP_COLORS.find(c=>c.code===ribbonColor).name));
  });
  const backgroundPicker = $('backgroundCustomColor');
  if (backgroundPicker) {
    renderColorSwatches('backgroundColors', backgroundColor, value => {
      backgroundColor = value;
      backgroundPicker.value = value;
      document.querySelectorAll('#backgroundColors .color-swatch').forEach(b => b.classList.toggle('selected', b.getAttribute('aria-label') === WRAP_COLORS.find(c=>c.hex.toLowerCase()===backgroundColor.toLowerCase())?.name));
      drawBouquet();
    }, true);
    backgroundPicker.addEventListener('input', event => {
      backgroundColor = event.target.value;
      document.querySelectorAll('#backgroundColors .color-swatch').forEach(b => b.classList.toggle('selected', b.title === ''));
      document.querySelectorAll('#backgroundColors .color-swatch').forEach(b => {
        const match = WRAP_COLORS.find(c=>c.hex.toLowerCase()===backgroundColor.toLowerCase());
        b.classList.toggle('selected', !!match && b.getAttribute('aria-label')===match.name);
      });
      drawBouquet();
    });
  }
  document.querySelectorAll('[data-wrap-design],[data-ribbon-design]').forEach(button => {
    button.addEventListener('click', () => {
      if (button.disabled) return;
      const selector = button.hasAttribute('data-wrap-design') ? '[data-wrap-design]' : '[data-ribbon-design]';
      document.querySelectorAll(selector).forEach(b => {
        b.classList.toggle('selected', b===button);
        b.setAttribute('aria-pressed', b===button ? 'true' : 'false');
      });
    });
  });
  updateWrappingPreview();
  if (backgroundPicker) backgroundPicker.value = backgroundColor;
}

async function drawBouquet() {
  const token = ++drawToken;
  drawReady = false;
  $('saveBtn').disabled = true; $('shareBtn').disabled = true; if ($('createRecipientLinkBtn')) $('createRecipientLinkBtn').disabled = true;
  ctx.clearRect(0, 0, 1000, 1200);
  ctx.fillStyle = backgroundColor; ctx.fillRect(0, 0, 1000, 1200);
  if (!selected.size) { ctx.fillStyle = '#9b8e80'; ctx.textAlign = 'center'; ctx.font = '28px serif'; ctx.fillText('花を選んでね', 500, 590); currentDataUrl=''; return; }
  // Layer order: wrapper back -> existing flower positions -> wrapper front -> ribbon.
  const back = await loadImage(wrapperFile('B', wrapperColor)); if (token !== drawToken) return;
  const front = await loadImage(wrapperFile('F', wrapperColor)); if (token !== drawToken) return;
  const ribbon = await loadImage(ribbonFile(ribbonColor)); if (token !== drawToken) return;
  if (back) drawImageContain(back, 80, 70, 840, 1060);
  const flowers = [...selected.values()];
  const loaded = await Promise.all(flowers.map(f => loadImage(flowerImageName(f)))); if (token !== drawToken) return;
  const valid = loaded.map((image, index) => ({ image, index })).filter(item => item.image);
  const validImages = valid.map(item => item.image);
  const positions = adjustFlowerPositions(validImages);
  // Reverse draw order: instance ① is drawn last and is always in front.
  for (let i = valid.length - 1; i >= 0; i--) {
    const { image } = valid[i];
    const { x, y } = positions[i];
    drawImageContain(image, x - 170, y - 210, 340, 420);
  }
  if (front) drawImageContain(front, 80, 70, 840, 1060);
  if (ribbon) ctx.drawImage(ribbon, 320, 735, 360, 329); // 67% size; moved slightly upward to align the knot with the wrapper neck
  if (selectedTitle) { const titleImage = await loadImage(selectedTitle); if (token !== drawToken) return; if (titleImage) drawImageContain(titleImage,180,930,640,105); }
  ctx.fillStyle='#786e63'; ctx.textAlign='center'; ctx.font='22px serif';
  const message=$('message').value.trim(); if(message) wrapText(message,32).slice(0,2).forEach((line,i)=>ctx.fillText(line,500,1120+i*30));
  currentDataUrl = '';
  drawReady = true; $('saveBtn').disabled = false; $('shareBtn').disabled = false; if ($('createRecipientLinkBtn')) $('createRecipientLinkBtn').disabled = false;
}

function updateTitleSelection() {
  document.querySelectorAll('[data-title]').forEach(b => b.classList.toggle('selected', b.dataset.title === selectedTitle));
}
function setPage(page) {
  if (page < 1 || page > 6) return;
  currentPage = page;
  document.querySelectorAll('.page').forEach(section => {
    const active = Number(section.dataset.page) === page;
    section.hidden = !active; section.classList.toggle('active', active);
    if (active) { section.classList.remove('page-enter'); void section.offsetWidth; section.classList.add('page-enter'); }
  });
  $('intro').hidden = page !== 1;
  document.querySelectorAll('.roadmap-step').forEach(step => {
    const key = step.dataset.step;
    const active = (page <= 2 && key === 'event') || (page === 3 && key === 'flower') || (page === 4 && key === 'wrapping') || (page === 5 && key === 'message') || (page === 6 && key === 'complete');
    step.classList.toggle('active', active);
    const completed = (page > 2 && key === 'event') || (page > 3 && key === 'flower') || (page > 4 && key === 'wrapping') || (page > 5 && key === 'message');
    step.classList.toggle('completed', completed);
  });
  if (page === 6) {
    drawBouquet();
    $('feedback').textContent='花束が完成したよ。PNG保存や共有ができるよ。';
    // Recalculate after the hidden page becomes visible and layout dimensions settle.
    requestAnimationFrame(() => requestAnimationFrame(updateFlowerOrderScrollbar));
  }
  window.scrollTo({top:0,behavior:'smooth'});
}
function resetAll() {
  selected.clear(); month.value=''; selectedTitle=''; selectedGroup=''; selectedSubcategory=''; selectedWrapping='01'; wrapperColor='IV'; ribbonColor='IV'; backgroundColor='#F8F4EE'; $('message').value=''; $('giverName').value=''; $('recipientName').value=''; $('recipientLinkFeedback').textContent=''; $('selectedBirthMonth').textContent='選択した誕生月：未選択';
  document.querySelectorAll('[data-group]').forEach(b=>b.classList.remove('selected'));
  document.querySelectorAll('[data-title]').forEach(b=>b.classList.toggle('selected',b.dataset.title===''));
  updateWrappingPreview(); const backgroundPicker = $('backgroundCustomColor'); if (backgroundPicker) backgroundPicker.value=backgroundColor;
  document.querySelectorAll('#wrapperColors .color-swatch').forEach(b=>b.classList.toggle('selected', b.getAttribute('aria-label') === 'アイボリー'));
  document.querySelectorAll('#ribbonColors .color-swatch').forEach(b=>b.classList.toggle('selected', b.getAttribute('aria-label') === 'アイボリー'));
  document.querySelectorAll('#backgroundColors .color-swatch').forEach(b=>b.classList.toggle('selected', b.getAttribute('aria-label') === 'アイボリー'));
  updateFlowerState(); drawBouquet(); $('page1Next').disabled=true; setPage(1);
}

document.querySelectorAll('[data-group]').forEach(button => button.addEventListener('click', () => {
  if (button.disabled) return;
  selectedGroup = button.dataset.group;
  selectedSubcategory = '';
  document.querySelectorAll('[data-group]').forEach(b=>b.classList.toggle('selected',b===button));
  month.value = '';
  $('selectedBirthMonth').textContent='選択した誕生月：未選択';
  $('page1Next').disabled=false;
  renderSubcategories();
  renderGrid(); updateFlowerState();
}));
$('page1Next').addEventListener('click',()=>{ if(selectedGroup) setPage(2); });
$('page2Next').addEventListener('click',()=>{
  if(selectedGroup === 'birthday' && selectedSubcategory !== '') setPage(3);
});
month.addEventListener('change',()=>{ if(month.value !== '') { selectedSubcategory=month.value; $('selectedBirthMonth').textContent=`選択した誕生月：${Number(month.value)+1}月`; } renderGrid(); updateFlowerState(); });
$('page3Next').addEventListener('click',()=>{ if(selected.size) setPage(4); });
// Wrapping colors and background remain selected when navigating between pages.

$('page4Next').addEventListener('click',()=>{ if(selectedWrapping) setPage(5); });
document.querySelectorAll('[data-title]').forEach(btn=>btn.addEventListener('click',()=>{selectedTitle=btn.dataset.title;updateTitleSelection();}));
$('message').addEventListener('input',()=>{ if(currentPage===6) drawBouquet(); });
$('page5Next').addEventListener('click',()=>{ drawBouquet(); setPage(6); });
document.querySelectorAll('[data-back]').forEach(button=>button.addEventListener('click',()=>setPage(currentPage-1)));
document.querySelectorAll('[data-reset]').forEach(button=>button.addEventListener('click',resetAll));
$('editMessageBtn').addEventListener('click',()=>setPage(5));


function bytesToBase64Url(bytes) {
  let binary = '';
  bytes.forEach(byte => binary += String.fromCharCode(byte));
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}
async function createRecipientLink() {
  const feedback = $('recipientLinkFeedback');
  const button = $('createRecipientLinkBtn');
  if (!drawReady || !selected.size) { feedback.textContent = '花束の準備ができてから作成してね。'; return; }
  if (!window.crypto?.subtle) { feedback.textContent = 'このブラウザでは暗号化リンクを作成できません。HTTPSで開いてね。'; return; }
  button.disabled = true;
  try {
    const payload = {
      version: 1,
      createdAt: Date.now(),
      group: selectedGroup,
      subcategory: selectedSubcategory,
      giver: $('giverName').value.trim().slice(0,20),
      recipient: $('recipientName').value.trim().slice(0,20),
      message: $('message').value.trim().slice(0,200),
      title: selectedTitle,
      wrapperColor,
      ribbonColor,
      flowers: [...selected.values()].map(f => ({id:f.masterId || f.id}))
    };
    const encoder = new TextEncoder();
    const key = await crypto.subtle.generateKey({name:'AES-GCM',length:256}, true, ['encrypt']);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encrypted = await crypto.subtle.encrypt({name:'AES-GCM',iv}, key, encoder.encode(JSON.stringify(payload)));
    const rawKey = await crypto.subtle.exportKey('raw', key);
    const keyText = bytesToBase64Url(new Uint8Array(rawKey));
    const payloadText = bytesToBase64Url(new Uint8Array([...iv, ...new Uint8Array(encrypted)]));
    const url = new URL('recipient.html', window.location.href);
    url.hash = `p=${payloadText}&k=${keyText}`;
    const link = url.toString();
    feedback.textContent = '受取人用リンクを作成したよ。共有メニューから送ってね。';
    if (navigator.share) {
      try { await navigator.share({title:'Bloom for you｜花束が届きました',text:'あなたに花束が届いています。',url:link}); }
      catch (e) { if (e?.name !== 'AbortError') { await navigator.clipboard.writeText(link); feedback.textContent='リンクをコピーしたよ。相手に送ってね。'; } }
    } else {
      await navigator.clipboard.writeText(link);
      feedback.textContent = 'リンクをコピーしたよ。相手に送ってね。';
    }
  } catch (error) {
    console.error(error);
    feedback.textContent = 'リンクを作成できませんでした。HTTPSで開いているか確認してね。';
  } finally { button.disabled = false; }
}

function makePngFile() {
  const dataUrl=canvas.toDataURL('image/png');
  const binary=atob(dataUrl.split(',')[1]); const bytes=new Uint8Array(binary.length);
  for(let i=0;i<binary.length;i++) bytes[i]=binary.charCodeAt(i);
  return {dataUrl,file:new File([bytes],'bloom-for-you-bouquet.png',{type:'image/png'})};
}
function openImageFallback(dataUrl,feedback) {
  const link=document.createElement('a'); link.href=dataUrl; link.target='_blank'; link.rel='noopener'; link.click();
  feedback.textContent='画像を別画面で開いたよ。画像を長押しして「写真に保存」を選んでね。';
}
function shareBouquet() {
  const feedback=$('feedback');
  if (!drawReady) { feedback.textContent='花束を準備中だよ。少し待ってから押してね。'; return; }
  try {
    const {dataUrl,file}=makePngFile();
    if(navigator.share && navigator.canShare && navigator.canShare({files:[file]})) {
      const promise=navigator.share({files:[file],title:'Bloom for you'});
      promise.then(()=>feedback.textContent='共有メニューから保存・送信先を選んでね。').catch(e=>{if(e?.name==='AbortError')feedback.textContent='共有をキャンセルしたよ。';else openImageFallback(dataUrl,feedback);});
    } else openImageFallback(dataUrl,feedback);
  } catch(e) { console.error(e); feedback.textContent='画像を作成できませんでした。ページを再読み込みしてね。'; }
}
$('createRecipientLinkBtn').addEventListener('click',createRecipientLink);
$('saveBtn').addEventListener('click',()=>shareBouquet());
$('shareBtn').addEventListener('click',()=>shareBouquet());

$('page1Next').disabled=true; $('page2Next').disabled=true; setupFlowerOrderDrag(); setupWrappingControls(); renderSubcategories(); renderGrid(); updateFlowerState(); updateTitleSelection(); drawBouquet();
})();