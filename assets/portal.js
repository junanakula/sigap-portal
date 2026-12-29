const $=id=>document.getElementById(id),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let data={};const safeImg=u=>/^https:\/\/[A-Za-z0-9.-]+\/[^\s<>]*\.(jpg|jpeg|png|webp)(\?[^\s<>]*)?$/i.test(u)&&!/drive\.google|docs\.google|googleusercontent/i.test(u);
function empty(t,d){return '<div class="empty"><b>'+esc(t)+'</b>'+esc(d)+'</div>'}
function cover(c,selected=null){let m=selected||(data.media||[]).find(x=>x.public_key===c.public_key&&(x.inline||safeImg(x.url_media_publik)));return '<div class="cover">'+(m?(m.inline?'<img loading="lazy" data-inline="'+esc(m.public_media_key)+'" alt="'+esc(m.alt_text||c.judul)+'">':'<img loading="lazy" referrerpolicy="no-referrer" src="'+esc(m.url_media_publik)+'" alt="'+esc(m.alt_text||c.judul)+'">'):'<span aria-label="Belum ada foto">▧</span>')+'</div>';}
const imageCache=new Map();
const imageQueue=[];let activeImages=0;
function pumpImages(){while(activeImages<3&&imageQueue.length){const task=imageQueue.shift();activeImages++;SIGAP_API.request('image',task.key).then(task.resolve,()=>task.resolve(null)).finally(()=>{activeImages--;pumpImages();});}}
function publicImage(key){if(!imageCache.has(key))imageCache.set(key,new Promise(resolve=>{imageQueue.push({key,resolve});pumpImages();}));return imageCache.get(key);}
function imageDataURI(r){return r&&['image/jpeg','image/png'].includes(r.mime)&&typeof r.base64==='string'&&r.base64.length<=333336&&/^[A-Za-z0-9+/]+={0,2}$/.test(r.base64)?'data:'+r.mime+';base64,'+r.base64:'';}
const fallbackHeroSrc=$('hero-photo')?.getAttribute?.('src')||'';
let heroSeq=0;
function renderHero(d){
 const seq=++heroSeq,el=$('hero-photo'),caption=$('hero-caption');
 function fallback(){el.onload=null;el.onerror=null;if(fallbackHeroSrc)el.src=fallbackHeroSrc;el.alt='Ilustrasi ruang UKS yang bersih dan tertata';caption.textContent='Ilustrasi ruang UKS';}
 fallback();
 if(!d.ready)return;
 // Only approved gallery media from the current public snapshot may become a hero photograph.
 const galleries=(d.content||[]).filter(c=>c.jenis==='GALERI');
 const gallery=galleries.find(c=>(d.media||[]).some(m=>m.public_key===c.public_key&&(m.inline||safeImg(m.url_media_publik))));
 if(!gallery)return;
 const media=(d.media||[]).find(m=>m.public_key===gallery.public_key&&(m.inline||safeImg(m.url_media_publik)));
 function show(src){if(seq!==heroSeq||!src)return;el.onload=()=>{if(seq!==heroSeq)return;el.alt=media.alt_text||gallery.judul||'Dokumentasi kegiatan UKS';caption.textContent='Dokumentasi galeri: '+(gallery.judul||'Kegiatan UKS');};el.onerror=()=>{if(seq===heroSeq)fallback();};el.referrerPolicy='no-referrer';el.src=src;}
 if(media.inline)publicImage(media.public_media_key).then(r=>show(imageDataURI(r)));else show(media.url_media_publik);
}

const imageObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){imageObserver.unobserve(entry.target);loadInlineImage(entry.target);}}),{rootMargin:'180px'}):null;
function loadInlineImage(img){const key=img.dataset.inline;publicImage(key).then(r=>{const src=imageDataURI(r);if(src)img.src=src;else img.alt='Gambar tidak tersedia';});}
function hydrateImages(container){container.querySelectorAll('[data-inline]').forEach(img=>imageObserver?imageObserver.observe(img):loadInlineImage(img));}
function cards(container,kind){let list=(data.content||[]).filter(c=>c.jenis===kind).sort((a,b)=>Number(a.urutan||0)-Number(b.urutan||0));$(container).innerHTML=list.length?'<div class="content-grid">'+list.map(c=>'<article class="card content-card">'+cover(c)+'<div class="card-body"><span class="meta">'+esc(c.tgl_kegiatan||'')+'</span><h3>'+esc(c.judul)+'</h3><p>'+esc(c.ringkasan)+'</p><button class="btn" data-key="'+esc(c.public_key)+'">Baca selengkapnya</button></div></article>').join('')+'</div>':empty('Belum ada '+(kind==='GALERI'?'galeri':'konten')+' terbit','Konten akan muncul setelah disetujui pengelola.');$(container).querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>open(b.dataset.key));hydrateImages($(container));}
function open(key){let c=data.content.find(x=>x.public_key===key);if(!c)return;$('detail').innerHTML='<h2>'+esc(c.judul)+'</h2><p class="meta">'+esc(c.tgl_kegiatan||'')+'</p>'+(data.media||[]).filter(m=>m.public_key===key&&(m.inline||safeImg(m.url_media_publik))).map(m=>cover(c,m)).join('')+'<p>'+esc(c.isi_aman||c.ringkasan)+'</p>';$('modal').classList.remove('hidden');hydrateImages($('detail'));$('close').focus();}
$('close').onclick=()=>$('modal').classList.add('hidden');document.addEventListener('keydown',e=>{if(e.key==='Escape')$('modal').classList.add('hidden');});$('menu').onclick=()=>{$('nav').classList.toggle('open');$('menu').setAttribute('aria-expanded',$('nav').classList.contains('open'));};$('nav').querySelectorAll('a').forEach(a=>a.onclick=()=>{$('nav').classList.remove('open');$('menu').setAttribute('aria-expanded','false');});
function render(d){data=d||{};renderHero(data);let c=data.config||{};$('school-header').textContent=$('school-title').textContent=c.nama_sekolah||'UPT SMP Negeri 4 Pringsewu';$('slogan').textContent=c.slogan||'Cepat Melayani, Peduli Kesehatan, Sehat Bersama.';$('school-contact').textContent=c.kontak_resmi||'Informasi kontak resmi belum diterbitkan.';$('school-address').textContent=c.alamat_resmi||'';$('notice').textContent=!data.ready?'Portal belum menerima snapshot yang terbit. Hubungi pengelola sekolah.':'';$('notice').classList.toggle('hidden',!$('notice').textContent);let stats=(data.stats||[]).filter(s=>Number(s.count)>=5&&/^\d{4}-\d{2}$/.test(s.periode));if(stats.length){let max=Math.max(...stats.map(s=>Number(s.count)));$('chart-container').innerHTML='<div class="chart">'+stats.map(s=>'<div class="barwrap" title="'+esc(s.periode)+': '+Number(s.count).toLocaleString('id-ID')+' kunjungan"><div class="bartrack"><div class="bar" style="height:'+Math.max(1,100*Number(s.count)/max)+'%"><span class="bval">'+Number(s.count).toLocaleString('id-ID')+'</span></div></div><span class="blabel">'+esc(s.periode)+'</span></div>').join('')+'</div>';$('updated').textContent=data.updated?'Diperbarui: '+data.updated.replace('T',' '):'';}else{$('chart-container').innerHTML=empty('Belum ada statistik terbit','Data ditampilkan setelah ditinjau pengelola.');$('updated').textContent='';}cards('news','BERITA');cards('gallery','GALERI');if((data.content||[]).some(c=>c.jenis==='PROGRAM'))cards('program-content','PROGRAM');}
function applyPortalBrand(image){
 const src=image&&['image/jpeg','image/png'].includes(image.mime)&&typeof image.base64==='string'&&image.base64.length<=160000&&/^[A-Za-z0-9+/]+={0,2}$/.test(image.base64)?'data:'+image.mime+';base64,'+image.base64:'';
 for(const id of ['portal-brand-1','portal-brand-2','portal-brand-3']){const el=$(id);if(el){el.innerHTML=src?'<img src="'+esc(src)+'" alt="Logo SIGAP">':'S';el.classList.toggle('has-logo',!!src);}}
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
loadPortal();
