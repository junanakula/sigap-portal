// Public transport only; no credentials, no private data, no write methods.
// Uses fetch (JSON) when available; documented Apps Script JSONP as an opt-in
// fallback for the explicitly public /exec deployment.
(function(){
 'use strict';
 const cfg=window.SIGAP_CONFIG||{},raw=String(cfg.PUBLIC_API_URL||'').trim();
 const endpoint=/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{10,250}\/exec$/.test(raw)?raw:'';
 let mode='fetch',routeSelected=false;
 function urlFor(route,key,callback){
  if(!endpoint)throw Error('Endpoint publik belum dikonfigurasi.');
  if(!['portal','image','health'].includes(route))throw Error('Rute publik tidak dikenal.');
  if(route==='image'&&!/^[A-Za-z0-9-]{8,100}$/.test(String(key||'')))throw Error('ID gambar tidak valid.');
  if(route!=='image'&&key)throw Error('Parameter tidak valid.');
  const u=new URL(endpoint);u.searchParams.set('api',route);
  if(route==='image')u.searchParams.set('key',key);
  if(callback)u.searchParams.set('callback',callback);
  return u.href;
 }
 function unpack(v){if(!v||v.version!=='2.0'||typeof v.ok!=='boolean')throw Error('Respons API tidak kompatibel.');if(v.ok!==true){const e=Error('Data publik belum tersedia.');e.apiResponse=true;throw e;}return v.data;}
 async function byFetch(route,key){
  const ctrl=new AbortController();const timer=setTimeout(()=>ctrl.abort(),8000);
  try{
   const response=await fetch(urlFor(route,key),{method:'GET',mode:'cors',credentials:'omit',cache:'no-store',redirect:'follow',referrerPolicy:'no-referrer',signal:ctrl.signal});
   if(!response.ok)throw Error('API belum dapat diakses.');
   return unpack(await response.json());
  }finally{clearTimeout(timer);}
 }
 function byJsonp(route,key){return new Promise((resolve,reject)=>{
  const bytes=new Uint8Array(16);crypto.getRandomValues(bytes);
  const cb='sigapCb_'+Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('');
  const script=document.createElement('script');
  let settled=false,timer;
  function finish(error,value){
   if(settled)return;settled=true;clearTimeout(timer);script.remove();
   delete window[cb];if(error)reject(error);else resolve(value);
  }
  window[cb]=v=>{try{finish(null,unpack(v));}catch(e){finish(e);}};
  script.onerror=()=>finish(Error('Koneksi API publik gagal.'));
  script.async=true;script.referrerPolicy='no-referrer';script.src=urlFor(route,key,cb);
  timer=setTimeout(()=>finish(Error('Koneksi API publik terlalu lama.')),18000);
  document.head.appendChild(script);
 });}
 async function request(route,key){
  // Validate route and config before performing any network action.
  urlFor(route,key);
  if(mode==='jsonp')return byJsonp(route,key);
  try{const result=await byFetch(route,key);routeSelected=true;return result;}
  catch(e){if(e.apiResponse||cfg.ENABLE_PUBLIC_JSONP!==true||routeSelected)throw e;mode='jsonp';const result=await byJsonp(route,key);routeSelected=true;return result;}
 }
 window.SIGAP_API=Object.freeze({configured:()=>!!endpoint,request});
})();
