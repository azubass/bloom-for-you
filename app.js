(() => {
const $=id=>document.getElementById(id), month=$('month'), grid=$('flowerGrid'), canvas=$('bouquetCanvas'), ctx=canvas.getContext('2d');
const selected=new Map(); let currentFlowers=[];
const monthNames=Array.from({length:12},(_,i)=>`${i+1}月`);
monthNames.forEach((name,i)=>{const o=document.createElement('option');o.value=i;o.textContent=name;month.appendChild(o)});
function assetPath(f){return f.file}
function imageCandidates(path){
 const out=[path];
 if(path.toLowerCase().endsWith('.png')){
  out.push(path+'.PNG');
  out.push(path.slice(0,-4)+'.PNG');
 }
 return [...new Set(out)];
}
function loadImage(src){
 return new Promise(resolve=>{
  const candidates=imageCandidates(src); let i=0;
  const im=new Image();
  im.onload=()=>resolve(im);
  im.onerror=()=>{i++; if(i<candidates.length) im.src=candidates[i]; else resolve(null)};
  im.src=candidates[i];
 });
}
function renderGrid(){
 if(month.value===''){grid.innerHTML='<p class="empty">まずは誕生月を選んでね。</p>';return}
 const m=Number(month.value), list=[...FLOWER_DATA.months[m].map(f=>({...f,birthday:false})),...FLOWER_DATA.birthday.map(f=>({...f,birthday:true}))];
 grid.innerHTML=''; list.forEach(f=>{
  const b=document.createElement('button');b.type='button';b.className='flower-card'+(selected.has(f.id)?' selected':'');b.disabled=!selected.has(f.id)&&selected.size>=5;
  const img=document.createElement('img');img.src=assetPath(f);img.alt=f.name;img.loading='lazy';img.onerror=()=>{img.style.display='none'};
  const name=document.createElement('strong');name.textContent=f.name;
  const meaning=document.createElement('small');meaning.textContent=`花言葉：${f.meaning||'—'}`;
  b.append(img,name,meaning);b.addEventListener('click',()=>{if(selected.has(f.id))selected.delete(f.id);else if(selected.size<5)selected.set(f.id,f);update()});grid.append(b);
 });
}
function update(){ $('selectedCount').textContent=`${selected.size} / 5 種類選択中`; $('saveBtn').disabled=selected.size===0;renderGrid();drawBouquet();$('feedback').textContent=selected.size?'花束ができたよ。タイトルやメッセージを整えてPNG保存してね。':'花を1〜5種類選んでね。';}

function drawImageContain(im,x,y,w,h){if(!im)return;const s=Math.min(w/im.width,h/im.height),dw=im.width*s,dh=im.height*s;ctx.drawImage(im,x+(w-dw)/2,y+(h-dh)/2,dw,dh)}
async function drawBouquet(){
 ctx.clearRect(0,0,1000,1200);ctx.fillStyle='#f7f0e7';ctx.fillRect(0,0,1000,1200);
 if(!selected.size){ctx.fillStyle='#9b8e80';ctx.textAlign='center';ctx.font='28px serif';ctx.fillText('誕生月と花を選んでね',500,590);return}
 const back=await loadImage('bouquet_back.png');
 const front=await loadImage('bouquet_front_ribbon.png');
 drawImageContain(back,80,70,840,1060);
 const flowers=[...selected.values()], positions=flowers.length===1?[[500,420,460,510]]:flowers.length===2?[[365,390,390,440],[635,390,390,440]]:flowers.length===3?[[300,390,360,420],[500,300,390,460],[700,390,360,420]]:flowers.length===4?[[300,360,340,410],[470,280,340,430],[650,350,340,410],[500,490,340,400]]:[[260,380,330,390],[420,270,330,420],[590,260,330,420],[750,380,330,390],[500,480,330,400]];
 const loaded=await Promise.all(flowers.map(f=>loadImage(assetPath(f))));
 positions.slice(0,flowers.length).forEach((p,i)=>{const [x,y,w,h]=p;drawImageContain(loaded[i],x-w/2,y-h/2,w,h)});
 drawImageContain(front,80,70,840,1060);
 ctx.textAlign='center';ctx.fillStyle='#51483f';ctx.font='500 34px serif';const title=$('bouquetTitle').value.trim();if(title)ctx.fillText(title.slice(0,28),500,1080);
 ctx.fillStyle='#786e63';ctx.font='22px serif';const msg=$('message').value.trim();if(msg){const lines=wrapText(msg,32);lines.slice(0,2).forEach((line,i)=>ctx.fillText(line,500,1120+i*30))}
}
function wrapText(s,max){const out=[];while(s.length){out.push(s.slice(0,max));s=s.slice(max)}return out}
month.addEventListener('change',()=>{selected.clear();renderGrid();update()});
$('bouquetTitle').addEventListener('input',drawBouquet);$('message').addEventListener('input',drawBouquet);
$('saveBtn').addEventListener('click',()=>{const a=document.createElement('a');a.download='bloom-for-you-birthday-bouquet.png';a.href=canvas.toDataURL('image/png');a.click()});
$('resetBtn').addEventListener('click',()=>{selected.clear();month.value='';$('bouquetTitle').value='';$('message').value='';renderGrid();update()});
renderGrid();update();
})();