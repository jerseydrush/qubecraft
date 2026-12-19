/* Prepare the deterministic base atlas before the classic game fragments execute. */
'use strict';
(function startAtlasLoader(scope, script) {
  const root = new URL('.', script.src);
  const stages = [script.dataset.main, script.dataset.network].filter(Boolean)
    .flatMap(list => list.split(',')).map(path => path.trim()).filter(Boolean);
  // Evaluation remains ordered; fetch the fragments concurrently on slow mobile links.
  for(const path of stages){
    const hint=document.createElement('link');hint.rel='preload';hint.as='script';
    hint.href=new URL(path,document.baseURI).href;document.head.append(hint);
  }
  const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms, null));
  const cacheKey = 'base-atlas';
  function withAtlasCache(mode, payload) {
    return new Promise(resolve => {
      if (!scope.indexedDB) return resolve(null);
      let open;
      try {open=scope.indexedDB.open('qc_procedural_assets_v1', 1)} catch {return resolve(null)}
      open.onupgradeneeded = () => {
        if (!open.result.objectStoreNames.contains('atlas')) open.result.createObjectStore('atlas');
      };
      open.onerror = open.onblocked = () => resolve(null);
      open.onsuccess = () => {
        const db=open.result;
        try {
          const tx=db.transaction('atlas',mode==='read'?'readonly':'readwrite');
          const store=tx.objectStore('atlas'),request=mode==='read'?store.get(cacheKey):store.put(payload,cacheKey);
          tx.oncomplete=()=>{db.close();resolve(request.result??null)};
          tx.onabort=tx.onerror=()=>{db.close();resolve(null)};
        } catch {db.close();resolve(null)}
      };
    });
  }
  function computeAtlas(timeout=2500) {
    if (!scope.QCAtlas||typeof scope.Worker!=='function'||typeof scope.OffscreenCanvas!=='function') return Promise.resolve(null);
    return new Promise(resolve => {
      let worker,timer;
      const end = (data) => {clearTimeout(timer);worker?.terminate();resolve(data)};
      try {worker=new Worker(new URL('atlas-worker.js',root),{type:'module'})} catch {return end(null)}
      timer=setTimeout(()=>end(null),timeout);
      worker.onmessage=event=>end(QCAtlas.accepts(event.data)?event.data:null);
      worker.onerror=worker.onmessageerror=()=>end(null);
      worker.postMessage({type:'draw',version:QCAtlas.version});
    });
  }
  async function prepare() {
    const cached=await Promise.race([withAtlasCache('read'),sleep(100)]);
    if (scope.QCAtlas?.accepts(cached)) {scope.QCAtlasBackend='cache';return cached}
    const generated=await computeAtlas();
    if (generated) {
      scope.QCAtlasBackend='worker';
      // The game extends the palette after startup; cache only the pristine base values.
      const pristine={...generated,palette:{colors:generated.palette.colors.slice(),glassPalette:generated.palette.glassPalette.map(row=>row.slice())}};
      void withAtlasCache('write',pristine);
    }
    else scope.QCAtlasBackend='canvas';
    return generated;
  }
  function loadScript(path) {
    return new Promise((resolve,reject) => {
      const tag=document.createElement('script');
      tag.src=new URL(path,document.baseURI).href;tag.async=false;
      tag.onload=resolve;tag.onerror=()=>reject(new Error('Qubecraft could not load '+path));
      document.body.append(tag);
    });
  }
  Promise.resolve().then(prepare).catch(()=>null).then(async prepared => {
    if (prepared) scope.QCPreparedAtlas=prepared;
    for (const path of stages) await loadScript(path);
  }).catch(error=>{
    console.error(error);
    const menu=document.getElementById('menu')?.querySelector('.panel');
    if(menu){
      const message=document.createElement('p');message.className='note';message.setAttribute('role','alert');
      message.textContent='Qubecraft did not load. Reload the page or open it in your browser.';menu.append(message);
    }
  });
})(globalThis, document.currentScript);
