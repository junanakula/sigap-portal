const $=id=>document.getElementById(id),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let data={};const safeImg=u=>/^https:\/\/[A-Za-z0-9.-]+\/[^\s<>]*\.(jpg|jpeg|png|webp)(\?[^\s<>]*)?$/i.test(u)&&!/drive\.google|docs\.google|googleusercontent/i.test(u);
function empty(t,d){return '<div class="empty"><b>'+esc(t)+'</b>'+esc(d)+'</div>'}
function cover(c,selected=null){let m=selected||(data.media||[]).find(x=>x.public_key===c.public_key&&(x.inline||safeImg(x.url_media_publik)));return '<div class="cover">'+(m?(m.inline?'<img loading="lazy" data-inline="'+esc(m.public_media_key)+'" alt="'+esc(m.alt_text||c.judul)+'">':'<img loading="lazy" referrerpolicy="no-referrer" src="'+esc(m.url_media_publik)+'" alt="'+esc(m.alt_text||c.judul)+'">'):'<span aria-label="Belum ada foto">▧</span>')+'</div>';}
const imageCache=new Map();
const imageQueue=[];let activeImages=0;
function pumpImages(){while(activeImages<3&&imageQueue.length){const task=imageQueue.shift();activeImages++;SIGAP_API.request('image',task.key).then(task.resolve,()=>task.resolve(null)).finally(()=>{activeImages--;pumpImages();});}}
function publicImage(key){if(!imageCache.has(key))imageCache.set(key,new Promise(resolve=>{imageQueue.push({key,resolve});pumpImages();}));return imageCache.get(key);}
function imageDataURI(r){return r&&['image/jpeg','image/png'].includes(r.mime)&&typeof r.base64==='string'&&r.base64.length<=333336&&/^[A-Za-z0-9+/]+={0,2}$/.test(r.base64)?'data:'+r.mime+';base64,'+r.base64:'';}
// Public hero carousel. Use only media attached to the current published snapshot,
// plus locally supplied clearly labelled illustrations. No student/health data is read.
const HERO_FALLBACKS=[
 {key:'illustration-uks',src:'assets/ruang-uks.jpg',kind:'Ilustrasi',title:'Ruang UKS yang nyaman dan tertata',alt:'Ilustrasi ruang UKS yang bersih dan tertata'},
 {key:'illustration-handwashing',src:'assets/ilustrasi-cuci-tangan.jpg',kind:'Ilustrasi',title:'Fasilitas cuci tangan di lingkungan sekolah',alt:'Ilustrasi tempat cuci tangan yang bersih di lingkungan sekolah'}
];
const HERO_INTERVAL=6000,HERO_MAX=6;
const motion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
let heroSlides=[],heroFailed=new Set(),heroIndex=-1,heroRequested=-1,heroSeq=0,heroTimer=null,heroPaused=Boolean(motion?.matches),heroHover=false,heroFocus=false;
function publicHeroSlides(d){
 const out=[],seen=new Set();
 if(d?.ready===true){
  const contents=(Array.isArray(d.content)?d.content:[]).filter(c=>c&&['GALERI','BERITA','PROGRAM'].includes(c.jenis)&&c.public_key)
   .sort((a,b)=>Number(b.jenis==='GALERI')-Number(a.jenis==='GALERI')||String(b.tgl_kegiatan||'').localeCompare(String(a.tgl_kegiatan||''))||Number(a.urutan||0)-Number(b.urutan||0));
  const media=Array.isArray(d.media)?d.media:[];
  for(const content of contents){
   for(const m of media){
    if(!m||m.public_key!==content.public_key)continue;
    const inline=m.inline===true&&/^[A-Za-z0-9-]{8,100}$/.test(String(m.public_media_key||''));
    const external=!inline&&typeof m.url_media_publik==='string'&&safeImg(m.url_media_publik);
    if(!inline&&!external)continue;
    const key=inline?'inline:'+m.public_media_key:'url:'+m.url_media_publik;
    if(seen.has(key))continue;
    seen.add(key);out.push({key,inline:inline?m.public_media_key:null,src:external?m.url_media_publik:'',kind:'Dokumentasi kegiatan',title:String(content.judul||'Kegiatan UKS').slice(0,200),alt:String(m.alt_text||content.judul||'Dokumentasi kegiatan UKS').slice(0,250)});
    if(out.length>=HERO_MAX)break;
   }
   if(out.length>=HERO_MAX)break;
  }
 }
 // If fewer than two approved pictures exist, supplement with illustrations.
 // Approved pictures always come first; illustrations are never described as real events.
 if(out.length<2)out.push(...HERO_FALLBACKS);
 return out;
}
function clearHeroTimer(){if(heroTimer!==null)clearTimeout(heroTimer);heroTimer=null;}
function availableHeroIndices(){return heroSlides.map((_,i)=>i).filter(i=>!heroFailed.has(i));}
function scheduleHero(){
 clearHeroTimer();
 if(heroPaused||heroHover||heroFocus||document.hidden||availableHeroIndices().length<2||heroIndex<0)return;
 heroTimer=setTimeout(()=>stepHero(1,false),HERO_INTERVAL);
}
function controlHero(){
 const available=availableHeroIndices(),multiple=available.length>1,shown=Math.max(0,available.indexOf(heroIndex));
 $('hero-controls').hidden=!multiple;$('hero-prev').hidden=!multiple;$('hero-next').hidden=!multiple;
 $('hero-index').textContent=String(shown+1).padStart(2,'0')+' / '+String(available.length).padStart(2,'0');
 $('hero-play').setAttribute('aria-label',heroPaused?'Putar pergantian foto':'Jeda pergantian foto');
 $('hero-play-icon').textContent=heroPaused?'▶':'Ⅱ';$('hero-play-label').textContent=heroPaused?'Putar':'Jeda';
 $('hero-dots').querySelectorAll('[data-slide]').forEach(b=>{const i=Number(b.dataset.slide);b.disabled=heroFailed.has(i);b.setAttribute('aria-current',String(i===heroIndex));});
}
function supplementHeroIfNeeded(){
 if(availableHeroIndices().length>=2)return false;
 const included=new Set(heroSlides.map(s=>s.key));let added=false;
 for(const slide of HERO_FALLBACKS){if(!included.has(slide.key)){heroSlides.push(slide);added=true;}}
 if(added)buildHeroDots();return added;
}
function buildHeroDots(){
 const dots=$('hero-dots');dots.textContent='';
 heroSlides.forEach((slide,i)=>{
  const btn=document.createElement('button');btn.type='button';btn.className='hero-dot';btn.dataset.slide=String(i);btn.setAttribute('aria-label','Tampilkan foto '+(i+1)+': '+slide.title);btn.setAttribute('aria-current','false');btn.onclick=()=>showHeroSlide(i,1,true);dots.appendChild(btn);
 });
}
function preloadHero(src){
 return new Promise(resolve=>{
  if(!src){resolve(false);return;}
  const img=new Image();let finished=false;
  const done=ok=>{if(finished)return;finished=true;clearTimeout(t);img.onload=null;img.onerror=null;resolve(ok);};
  const t=setTimeout(()=>done(false),7000);
  img.referrerPolicy='no-referrer';img.onload=()=>done(true);img.onerror=()=>done(false);img.src=src;
  if(img.complete&&img.naturalWidth>0)done(true);
 });
}
function installHeroPhoto(slide,src,i,manual){
 const photo=$('hero-photo');photo.classList.remove('hero-arrive');photo.src=src;photo.alt=slide.alt;
 // Restart short image entrance transition, respecting reduced-motion CSS.
 void photo.offsetWidth;photo.classList.add('hero-arrive');
 $('hero-photo-kind').textContent=slide.kind;$('hero-caption').setAttribute('aria-live',manual?'polite':'off');$('hero-caption').textContent=slide.title;
 heroIndex=i;heroRequested=i;controlHero();scheduleHero();
}
async function showHeroSlide(start,direction=1,manual=false){
 clearHeroTimer();if(!heroSlides.length)return;
 const seq=++heroSeq,length=heroSlides.length;let i=((start%length)+length)%length;heroRequested=i;
 for(let n=0;n<length;n++,i=(i+direction+length)%length){
  if(seq!==heroSeq)return;
  if(heroFailed.has(i))continue;
  const slide=heroSlides[i];
  let src=slide.src;
  if(slide.inline){const payload=await publicImage(slide.inline);if(seq!==heroSeq)return;src=imageDataURI(payload);}
  const current=$('hero-photo').getAttribute('src');
  const ok=src&&((current===src&&$('hero-photo').complete&&$('hero-photo').naturalWidth>0)||await preloadHero(src));
  if(seq!==heroSeq)return;
  if(ok){supplementHeroIfNeeded();installHeroPhoto(slide,src,i,manual);return;}
  heroFailed.add(i);controlHero();
 }
 // Broken/withdrawn images never cause an empty carousel; use the known local illustration.
 if(seq===heroSeq){const firstNew=heroSlides.length;if(supplementHeroIfNeeded())return showHeroSlide(firstNew,1,manual);const s=HERO_FALLBACKS[0];heroSlides=[s];heroFailed=new Set();buildHeroDots();installHeroPhoto(s,s.src,0,manual);}
}
function stepHero(direction,manual=true){
 if(heroSlides.length<2)return;
 const base=heroRequested>=0?heroRequested:Math.max(0,heroIndex);
 return showHeroSlide(base+direction,direction,manual);
}
function renderHero(d){
 clearHeroTimer();heroSeq++;heroFailed=new Set();heroSlides=publicHeroSlides(d);heroIndex=-1;heroRequested=-1;
 buildHeroDots();controlHero();return showHeroSlide(0,1,false);
}
function wireHero(){
 const carousel=$('hero-carousel'),visual=$('hero-visual');
 $('hero-prev').onclick=()=>stepHero(-1,true);$('hero-next').onclick=()=>stepHero(1,true);
 $('hero-play').onclick=()=>{heroPaused=!heroPaused;controlHero();scheduleHero();};
 carousel.addEventListener('pointerenter',()=>{heroHover=true;clearHeroTimer();});
 carousel.addEventListener('pointerleave',()=>{heroHover=false;scheduleHero();});
 carousel.addEventListener('focusin',()=>{heroFocus=true;clearHeroTimer();});
 carousel.addEventListener('focusout',e=>{heroFocus=carousel.contains(e.relatedTarget);scheduleHero();});
 carousel.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();stepHero(e.key==='ArrowRight'?1:-1,true);}});
 let touchX=null,touchY=null;
 visual.addEventListener('touchstart',e=>{touchX=e.changedTouches[0].clientX;touchY=e.changedTouches[0].clientY;},{passive:true});
 visual.addEventListener('touchend',e=>{if(touchX===null)return;const dx=e.changedTouches[0].clientX-touchX,dy=e.changedTouches[0].clientY-touchY;touchX=null;touchY=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.3)stepHero(dx<0?1:-1,true);},{passive:true});
 visual.addEventListener('touchcancel',()=>{touchX=null;touchY=null;},{passive:true});
 document.addEventListener('visibilitychange',scheduleHero);
 motion?.addEventListener?.('change',e=>{if(e.matches)heroPaused=true;controlHero();scheduleHero();});
}
wireHero();

const imageObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){imageObserver.unobserve(entry.target);loadInlineImage(entry.target);}}),{rootMargin:'180px'}):null;
function loadInlineImage(img){const key=img.dataset.inline;publicImage(key).then(r=>{const src=imageDataURI(r);if(src)img.src=src;else img.alt='Gambar tidak tersedia';});}
function hydrateImages(container){container.querySelectorAll('[data-inline]').forEach(img=>imageObserver?imageObserver.observe(img):loadInlineImage(img));}
function cards(container,kind){let list=(data.content||[]).filter(c=>c.jenis===kind).sort((a,b)=>Number(a.urutan||0)-Number(b.urutan||0));$(container).innerHTML=list.length?'<div class="content-grid">'+list.map(c=>'<article class="card content-card">'+cover(c)+'<div class="card-body"><span class="meta">'+esc(c.tgl_kegiatan||'')+'</span><h3>'+esc(c.judul)+'</h3><p>'+esc(c.ringkasan)+'</p><button class="btn" data-key="'+esc(c.public_key)+'">Baca selengkapnya</button></div></article>').join('')+'</div>':empty('Belum ada '+(kind==='GALERI'?'galeri':'konten')+' terbit','Konten akan muncul setelah disetujui pengelola.');$(container).querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>open(b.dataset.key));hydrateImages($(container));}
function open(key){let c=data.content.find(x=>x.public_key===key);if(!c)return;$('detail').innerHTML='<h2>'+esc(c.judul)+'</h2><p class="meta">'+esc(c.tgl_kegiatan||'')+'</p>'+(data.media||[]).filter(m=>m.public_key===key&&(m.inline||safeImg(m.url_media_publik))).map(m=>cover(c,m)).join('')+'<p>'+esc(c.isi_aman||c.ringkasan)+'</p>';$('modal').classList.remove('hidden');hydrateImages($('detail'));$('close').focus();}
$('close').onclick=()=>$('modal').classList.add('hidden');document.addEventListener('keydown',e=>{if(e.key==='Escape')$('modal').classList.add('hidden');});$('menu').onclick=()=>{$('nav').classList.toggle('open');$('menu').setAttribute('aria-expanded',$('nav').classList.contains('open'));};$('nav').querySelectorAll('a').forEach(a=>a.onclick=()=>{$('nav').classList.remove('open');$('menu').setAttribute('aria-expanded','false');});
const MONTH_LABELS=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const monthValid=v=>/^\d{4}-(0[1-9]|1[0-2])$/.test(String(v||''));
function jakartaPeriod(d){
 if(monthValid(d?.currentPeriod))return d.currentPeriod;
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit'}).formatToParts(new Date());
 return parts.find(x=>x.type==='year').value+'-'+parts.find(x=>x.type==='month').value;
}
function safePublishedStats(d,current){
 const seen=new Set();
 if(d?.statsEnabled===false||d?.ready!==true)return [];
 return (Array.isArray(d.stats)?d.stats:[]).filter(r=>{
  if(!r||!monthValid(r.periode)||r.periode>=current||!Number.isSafeInteger(Number(r.count))||Number(r.count)<5||seen.has(r.periode))return false;
  seen.add(r.periode);return true;
 }).map(r=>({periode:r.periode,count:Number(r.count)})).sort((a,b)=>a.periode.localeCompare(b.periode));
}
function safeProvisionalStats(d,current){
 const p=d?.provisional,lower=Number(p?.lowerBound),upper=Number(p?.upperBound),asOf=String(p?.asOf||'');
 if(d?.ready!==true||d?.statsEnabled!==true||!p||p.periode!==current||!Number.isSafeInteger(lower)||lower<5||lower%5!==0||upper!==lower+4||!/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(asOf)||asOf.slice(0,7)!==current)return null;
 return {periode:current,count:lower,upperBound:upper,asOf,provisional:true};
}
function renderPublicChart(d){
 const current=jakartaPeriod(d),year=current.slice(0,4),stats=safePublishedStats(d,current),live=safeProvisionalStats(d,current),years=[...new Set([year,...stats.map(x=>x.periode.slice(0,4))])].sort((a,b)=>Number(b)-Number(a)),filter=$('stats-year');
 const previous=filter.value;
 filter.innerHTML=years.map(y=>'<option value="'+esc(y)+'">'+esc(y)+'</option>').join('');
 filter.value=years.includes(previous)?previous:year;
 filter.disabled=d?.statsEnabled===false||d?.ready!==true;
 const draw=()=>{
  const selected=years.includes(filter.value)?filter.value:year,finals=stats.filter(x=>x.periode.startsWith(selected+'-')),provisional=selected===year?live:null,rows=[...finals,...(provisional?[provisional]:[])];
  $('updated').textContent=d?.ready&&d.updated?'Snapshot diperbarui: '+String(d.updated).replace('T',' '):'';
  if(d?.statsEnabled===false){$('chart-container').innerHTML=empty('Publikasi statistik sedang nonaktif','Statistik akan tersedia setelah pengelola mengaktifkan publikasinya.');return;}
  if(d?.ready!==true){$('chart-container').innerHTML=empty('Statistik belum dapat dimuat','Periksa kembali koneksi atau hubungi pengelola sekolah.');return;}
  if(!rows.length){$('chart-container').innerHTML=empty('Belum ada statistik terbit untuk '+selected,'Statistik bulan berjalan tersedia sebagai rentang setelah memenuhi batas privasi; angka final tersedia setelah bulan berakhir. Bulan yang belum dirilis bukan berarti nol.');return;}
  const byMonth=new Map(rows.map(x=>[x.periode,x])),max=Math.max(...rows.map(r=>r.upperBound??r.count)),step=Math.max(5,Math.ceil(max/20)*5),ceiling=step*4,ticks=[ceiling,ceiling-step,ceiling-2*step,ceiling-3*step,0];
  const plot=MONTH_LABELS.map((label,i)=>{
   const period=selected+'-'+String(i+1).padStart(2,'0'),row=byMonth.get(period),isLive=row?.provisional===true,published=!!row;
   const value=published?isLive?row.count.toLocaleString('id-ID')+'–'+row.upperBound.toLocaleString('id-ID'):row.count.toLocaleString('id-ID'):'';
   const accessible=label+' '+selected+': '+(published?value+' kunjungan selesai'+(isLive?' (rentang sementara, batang menunjukkan batas bawah)':''):period===current?'bulan belum selesai; statistik sementara belum dirilis':period>current?'bulan belum berlangsung':'belum diterbitkan');
   return '<div class="stat-month '+(published?'stat-published':'stat-withheld')+'" role="img" aria-label="'+esc(accessible)+'"><div class="stat-track">'+(published?'<div class="stat-bar '+(isLive?'stat-provisional':'stat-final')+'" style="height:'+Math.max(1,row.count/ceiling*100)+'%" title="'+esc(accessible)+'"><span class="stat-value">'+esc(value)+'</span></div>':'<span class="stat-missing" title="'+esc(accessible)+'">—</span>')+'</div><span class="stat-label">'+esc(label)+(isLive?'<span class="stat-live-dot" aria-hidden="true"></span>':'')+'</span></div>';
  }).join('');
  const liveNote=provisional?'<div class="stat-live-summary"><span class="stat-live-label">Bulan berjalan · Sementara</span><strong>'+provisional.count.toLocaleString('id-ID')+'–'+provisional.upperBound.toLocaleString('id-ID')+' kunjungan</strong><span>Rentang terakhir diterbitkan '+esc(provisional.asOf)+'. Pemeriksaan statistik dijadwalkan harian.</span></div>':'';
  $('chart-container').innerHTML='<div class="stat-chart-top"><div><h3>Tren kunjungan '+esc(selected)+'</h3><p>'+finals.length+' bulan final'+(provisional?' · 1 bulan sementara':'')+'</p></div><span class="stat-unit">Kunjungan selesai</span></div>'+liveNote+'<div class="stat-scroll"><div class="stat-chart" role="group" aria-label="Diagram batang kunjungan selesai tahun '+esc(selected)+'"><div class="stat-axis" aria-hidden="true">'+ticks.map(t=>'<span>'+t.toLocaleString('id-ID')+'</span>').join('')+'</div><div class="stat-plot" style="--plot-lines:4"><div class="stat-gridlines" aria-hidden="true">'+ticks.map(()=>'<i></i>').join('')+'</div><div class="stat-months">'+plot+'</div></div></div></div><p class="stat-foot"><span class="stat-legend-square" aria-hidden="true"></span> Final <span class="stat-legend-live" aria-hidden="true"></span> Sementara (batang = batas bawah rentang) <span class="stat-legend-dash" aria-hidden="true">—</span> Belum dirilis (bukan nol).</p>';
 };
 filter.onchange=draw;draw();
}

function render(d){data=d||{};renderHero(data);let c=data.config||{};$('school-header').textContent=$('school-title').textContent=c.nama_sekolah||'UPT SMP Negeri 4 Pringsewu';$('slogan').textContent=c.slogan||'Cepat Melayani, Peduli Kesehatan, Sehat Bersama.';$('school-contact').textContent=c.kontak_resmi||'Informasi kontak resmi belum diterbitkan.';$('school-address').textContent=c.alamat_resmi||'';$('notice').textContent=!data.ready?'Portal belum menerima snapshot yang terbit. Hubungi pengelola sekolah.':'';$('notice').classList.toggle('hidden',!$('notice').textContent);renderPublicChart(data);cards('news','BERITA');cards('gallery','GALERI');if((data.content||[]).some(c=>c.jenis==='PROGRAM'))cards('program-content','PROGRAM');}
function applyPortalBrand(image){
 const custom=image&&['image/jpeg','image/png'].includes(image.mime)&&typeof image.base64==='string'&&image.base64.length<=160000&&/^[A-Za-z0-9+/]+={0,2}$/.test(image.base64)?'data:'+image.mime+';base64,'+image.base64:'';
 const src=custom||'assets/logo-sigap.png';
 for(const id of ['portal-brand-1','portal-brand-2','portal-brand-3']){const el=$(id);if(el){el.innerHTML='<img src="'+esc(src)+'" alt="Logo SIGAP">';el.classList.toggle('has-logo',true);}}
 if(src)$('portal-favicon')?.setAttribute('href',src);
}

async function loadPortal(){
 $('notice').textContent='Memuat informasi publik SIGAP...';$('notice').classList.remove('hidden');
 try{
  const bundle=await SIGAP_API.request('portal');
  if(!bundle||!bundle.portal||bundle.portal.ready!==true)throw Error('Snapshot belum tersedia.');
  applyPortalBrand(bundle.logo);render(bundle.portal);
 }catch(e){
  render({ready:false,config:{},content:[],media:[],stats:[]});
  $('notice').textContent=SIGAP_API.configured()?'Informasi publik belum dapat dimuat. Coba muat ulang halaman atau hubungi pengelola sekolah.':'Portal belum dikonfigurasi oleh pengelola sekolah.';
  $('notice').classList.remove('hidden');
 }
}
renderHero({ready:false});
loadPortal();
