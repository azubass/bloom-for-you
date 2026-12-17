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
let selectedWrapping = 'natural-pink';
let currentDataUrl = '';
let drawReady = false;
let orderDrag = null;
let orderDragTimer = null;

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
function renderFlowerOrder() {
  const container = $('flowerOrderList');
  if (!container) return;
  container.innerHTML = '';
  const flowers = [...selected.entries()];
  if (!flowers.length) {
    container.innerHTML = '<span class="order-empty">選んだ花がここに表示されるよ。</span>';
    return;
  }
  flowers.forEach(([instanceId, flower], index) => {
    const item = document.createElement('div');
    item.className = 'order-item';
    item.dataset.instanceId = instanceId;
    item.setAttribute('role', 'listitem');
    item.setAttribute('aria-label', `${index + 1}番目：${flower.name}`);
    const img = document.createElement('img');
    img.src = candidates(flowerImageName(flower))[0];
    img.alt = '';
    const number = document.createElement('span'); number.className = 'order-number'; number.textContent = String(index + 1);
    const name = document.createElement('span'); name.className = 'order-name'; name.textContent = flower.name;
    item.append(img, number, name);
    container.append(item);
  });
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
async function drawBouquet() {
  const token = ++drawToken;
  drawReady = false;
  $('saveBtn').disabled = true; $('shareBtn').disabled = true;
  ctx.clearRect(0, 0, 1000, 1200);
  ctx.fillStyle = '#f7f0e7'; ctx.fillRect(0, 0, 1000, 1200);
  if (!selected.size) { ctx.fillStyle = '#9b8e80'; ctx.textAlign = 'center'; ctx.font = '28px serif'; ctx.fillText('花を選んでね', 500, 590); currentDataUrl=''; return; }
  // Wrapping consists of two transparent PNG layers: back, flowers, then front/ribbon.
  const back = await loadImage('bouquet_back.png'); if (token !== drawToken) return;
  const front = await loadImage('bouquet_front_ribbon.png'); if (token !== drawToken) return;
  drawImageContain(back, 80, 70, 840, 1060);
  const flowers = [...selected.values()];
  // Restore the exact flower positions and display sizes from Bloom_for_you_MASTER.zip.
  // Keep the current drag-and-drop order: the reordered flower array maps to these slots.
  // Approved reference layout: the first (main) flower is lower in the center.
  // Other flowers sit higher and spread to both sides. All use the same render size.
  const positions = [
    [500,500,340,420],
    [300,385,340,420],
    [700,385,340,420],
    [155,455,340,420],
    [845,455,340,420],
    [360,270,340,420],
    [640,270,340,420],
    [500,185,340,420]
  ];
  const loaded = await Promise.all(flowers.map(f => loadImage(flowerImageName(f)))); if (token !== drawToken) return;
  positions.slice(0, flowers.length).forEach((p,i) => { const [x,y,w,h]=p; drawImageContain(loaded[i],x-w/2,y-h/2,w,h); });
  drawImageContain(front, 80, 70, 840, 1060);
  if (selectedTitle) { const titleImage = await loadImage(selectedTitle); if (token !== drawToken) return; if (titleImage) drawImageContain(titleImage,180,930,640,105); }
  ctx.fillStyle='#786e63'; ctx.textAlign='center'; ctx.font='22px serif';
  const message=$('message').value.trim(); if(message) wrapText(message,32).slice(0,2).forEach((line,i)=>ctx.fillText(line,500,1120+i*30));
  currentDataUrl = '';
  drawReady = true; $('saveBtn').disabled = false; $('shareBtn').disabled = false;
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
  if (page === 6) { drawBouquet(); $('feedback').textContent='花束が完成したよ。PNG保存や共有ができるよ。'; }
  window.scrollTo({top:0,behavior:'smooth'});
}
function resetAll() {
  selected.clear(); month.value=''; selectedTitle=''; selectedGroup=''; selectedSubcategory=''; selectedWrapping='natural-pink'; $('message').value=''; $('selectedBirthMonth').textContent='選択した誕生月：未選択';
  document.querySelectorAll('[data-group]').forEach(b=>b.classList.remove('selected'));
  document.querySelectorAll('[data-title]').forEach(b=>b.classList.toggle('selected',b.dataset.title===''));
  document.querySelectorAll('[data-wrapping]').forEach(b=>b.classList.toggle('selected',b.dataset.wrapping===selectedWrapping));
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
document.querySelectorAll('[data-wrapping]').forEach(button=>button.addEventListener('click',()=>{
  selectedWrapping=button.dataset.wrapping;
  document.querySelectorAll('[data-wrapping]').forEach(b=>{b.classList.toggle('selected',b===button);b.setAttribute('aria-pressed',b===button?'true':'false');});
}));
$('page4Next').addEventListener('click',()=>{ if(selectedWrapping) setPage(5); });
document.querySelectorAll('[data-title]').forEach(btn=>btn.addEventListener('click',()=>{selectedTitle=btn.dataset.title;updateTitleSelection();}));
$('message').addEventListener('input',()=>{ if(currentPage===6) drawBouquet(); });
$('page5Next').addEventListener('click',()=>{ drawBouquet(); setPage(6); });
document.querySelectorAll('[data-back]').forEach(button=>button.addEventListener('click',()=>setPage(currentPage-1)));
document.querySelectorAll('[data-reset]').forEach(button=>button.addEventListener('click',resetAll));
$('editMessageBtn').addEventListener('click',()=>setPage(5));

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
$('saveBtn').addEventListener('click',()=>shareBouquet());
$('shareBtn').addEventListener('click',()=>shareBouquet());

$('page1Next').disabled=true; $('page2Next').disabled=true; setupFlowerOrderDrag(); renderSubcategories(); renderGrid(); updateFlowerState(); updateTitleSelection(); drawBouquet();
})();