/* GitHub is the write authorization boundary. Credentials remain in memory. */
(function(root,factory){
 'use strict';
 const content=typeof module==='object'&&module.exports?require('./content-models.js'):root.TutuContent;
 const festivals=typeof module==='object'&&module.exports?require('./festival-model.js'):root.TutuFestivals;
 const categories=typeof module==='object'&&module.exports?require('./category-model.js'):root.TutuCategories;
 const media=typeof module==='object'&&module.exports?require('./media-model.js'):root.TutuMedia;
 const reports=typeof module==='object'&&module.exports?require('./report-model.js'):root.TutuReports;
 const homepage=typeof module==='object'&&module.exports?require('./homepage-text.js'):root.TutuHomepageText;
 const api=factory(content,festivals,categories,media,reports,homepage);
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TutuGitHub=api;
})(typeof window==='undefined'?globalThis:window,function(content,festivals,categories,media,reports,homepage){
 'use strict';
 const REPO='yilong691111/teacher-tutu',BRANCH='main';
 const REPO_URL='https://github.com/'+REPO;
 const SITE_URL='https://yilong691111.github.io/teacher-tutu/';
 const imagePattern=/^(?:assets\/(?:works\/[\w-]+|[\w-]+)\.(?:webp|jpe?g|png)|data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/=\r\n]+)$/;
 const FESTIVAL_DEFAULTS=Object.freeze({
  festivalTitle:'塗塗的日常',festivalSubtitle:'羊年賀歲祝福',
  festivalDescription:'紅色賀年服裝、藍色蠟筆祝福字、童趣的喜怒哀樂——這是一份來自塗塗的暖心新年禮物。',
  festivalTags:'喜氣羊羊\n吉羊迎春\n羊年大吉\n福星高照',
  festivalImage:'assets/works/009.webp',festivalImageAlt:'開春納福｜塗塗羊年賀歲祝福作品',
  festivalButtonText:'看看羊年系列 →',festivalButtonLink:'#gallery'
 });
 function validFestivalLink(value){
  if(typeof value!=='string'||!value||value.length>2000||/\s/.test(value))return false;
  if(['#top','#about','#characters','#gallery','#news','#series','#line','#line-catalog','#contact'].includes(value))return true;
  try{const u=new URL(value);return u.protocol==='https:'&&!!u.hostname&&!u.username&&!u.password;}catch{return false;}
 }
 class CmsError extends Error{constructor(message,code){super(message);this.code=code;}}
 function error(message,code='invalid'){return new CmsError(message,code);}
 function validateData(data){
  if(!data||typeof data.settings!=='object'||!data.settings||Array.isArray(data.settings)||!Array.isArray(data.gallery)||!Array.isArray(data.news))throw error('網站資料格式不正確。');
  if(!String(data.settings.brand||'').trim())throw error('請填寫品牌名稱。');
  if(homepage)homepage.validate(data.settings);
  const coloring=typeof module==='object'&&module.exports?require('./coloring-model.js'):window.TutuColoring;if(coloring)coloring.validate(data);
  const imageAssets=typeof module==='object'&&module.exports?require('./image-assets.js'):window.TutuImageAssets;if(imageAssets)imageAssets.validate(data);
  const taxonomy=typeof module==='object'&&module.exports?require('./taxonomy.js'):window.TutuTaxonomy;if(taxonomy)taxonomy.validate(data);
  if(content)content.validateCollections(data);
  if(reports)reports.validate(data);
  if(festivals)festivals.validate(data);
  if(categories)categories.validate(data);
  if(media)media.validate(data);
  try{const u=new URL(data.settings.lineUrl);if(u.protocol!=='https:'||u.username||u.password)throw 0;}catch{throw error('LINE 商店網址必須是完整的 HTTPS 網址。');}
  for(const [key,label,max,required] of [
   ['festivalTitle','主標題',90,true],['festivalSubtitle','系列名稱',90,false],
   ['festivalDescription','介紹',1500,false],['festivalTags','標籤',500,false],
   ['festivalImageAlt','圖片說明',200,true],['festivalButtonText','按鈕文字',80,true]
  ]){
   const v=data.settings[key];
   if(v!==undefined&&(typeof v!=='string'||v.length>max||(required&&!v.trim())))throw error('節慶系列'+label+'格式不正確，請檢查內容與字數。');
  }
  if(data.settings.festivalTags!==undefined){
   const tags=data.settings.festivalTags.split(/\r?\n/).map(t=>t.trim()).filter(Boolean);
   if(tags.length>8||tags.some(t=>t.length>40))throw error('節慶系列最多 8 個標籤，每個標籤最多 40 字。');
  }
  if(data.settings.festivalImage!==undefined&&(typeof data.settings.festivalImage!=='string'||!imagePattern.test(data.settings.festivalImage)))throw error('節慶系列圖片必須是網站內圖片或上傳的圖片。');
  if(data.settings.festivalButtonLink!==undefined&&!validFestivalLink(data.settings.festivalButtonLink))throw error('節慶系列按鈕連結必須是官網區塊或完整的 HTTPS 網址。');
  for(const [kind,list] of [['作品',data.gallery],['公告',data.news]]){
   const ids=new Set();
   for(const item of list){
    if(!item||typeof item.id!=='string'||!/^[\w-]{1,100}$/.test(item.id)||ids.has(item.id))throw error(kind+' ID 不正確或重複。');
    ids.add(item.id);
    if(typeof item.title!=='string'||!item.title.trim()||item.title.length>150)throw error(kind+'標題不可空白或超過 150 字。');
    if(kind==='作品'&&!imagePattern.test(item.image||''))throw error('作品圖片必須是網站內圖片或上傳的圖片。');
    if(kind==='公告'&&(!/^\d{4}-\d{2}-\d{2}$/.test(item.date||'')||Number.isNaN(Date.parse(item.date))||new Date(item.date).toISOString().slice(0,10)!==item.date))throw error('公告日期格式不正確。');
   }
  }
  if(new TextEncoder().encode(JSON.stringify(data)).length>12*1024*1024)throw error('資料超過 12 MB，請減少或縮小新圖片後再發布。');
  return data;
 }
 function serializeData(data){validateData(data);return 'window.TUTU_BOOTSTRAP = '+JSON.stringify(data,null,2).replace(/</g,'\\u003c')+';\n';}
 function parseData(text){
  const match=String(text).match(/^\s*window\.TUTU_BOOTSTRAP\s*=\s*([\s\S]*?)\s*;?\s*$/);
  if(!match)throw error('找不到網站內容，請勿匯入程式檔。');
  return validateData(JSON.parse(match[1]));
 }
 function decodeBase64(text){return new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(text.replace(/\s/g,'')),c=>c.charCodeAt(0)));}
 function hydrateDraft(local,published){
  if(content?.syncPublishedCharacters)local=content.syncPublishedCharacters(local,published);
  if(content?.syncPublishedCatalog)local=content.syncPublishedCatalog(local,published);
  if(festivals?.syncPublished)local=festivals.syncPublished(local,published);
  // Drafts saved before coloring books existed have no collection at all.
  // An existing array (including []) is an intentional edit and must survive.
  if(local&&!Object.prototype.hasOwnProperty.call(local,'coloringBooks')&&Array.isArray(published?.coloringBooks))local={...local,coloringBooks:structuredClone(published.coloringBooks)};
  const coloring=typeof module==='object'&&module.exports?require('./coloring-model.js'):window.TutuColoring;
  return coloring?.syncPublished?coloring.syncPublished(local,published):local;
 }
 function resolveDraft(local,remote,metadata){
  local=hydrateDraft(local,remote.data);
  const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])])):value;
  const same=local&&JSON.stringify(canonical(local))===JSON.stringify(canonical(remote.data));
  const needsAdoption=!!local&&!same&&metadata?.baseBlob!==remote.baseBlob;
  return {data:same||!local?structuredClone(remote.data):local,baseBlob:needsAdoption?null:remote.baseBlob,needsAdoption,dirty:!!local&&!same};
 }
 class DraftStore{
  constructor(storage){this.storage=storage;this.key='teacher-tutu-static-cms-v2';this.legacy='teacher-tutu-static-cms-v1';}
  read(){
   try{
    const record=JSON.parse(this.storage.getItem(this.key)||'null');
    if(record?.data?.settings&&Array.isArray(record.data.gallery)&&Array.isArray(record.data.news))return record;
    const legacy=JSON.parse(this.storage.getItem(this.legacy)||'null');
    if(legacy?.settings&&Array.isArray(legacy.gallery)&&Array.isArray(legacy.news))return {data:legacy,baseBlob:null};
   }catch{/* Storage may be unavailable. */}
   return null;
  }
  save(data,baseBlob){this.storage.setItem(this.key,JSON.stringify({data,baseBlob:baseBlob||null}));}
  clear(){this.storage.removeItem(this.key);this.storage.removeItem(this.legacy);}
 }
 class Client{
  #token='';
  constructor({fetch:fetcher=globalThis.fetch.bind(globalThis),timeout=30000,assets=typeof window!=='undefined'?window.TutuImageStore:null}={}){this.fetch=fetcher;this.timeout=timeout;this.assets=assets;}
  disconnect(){this.#token='';}
  get connected(){return !!this.#token;}
  async request(path,{method='GET',body,publicOnly=false}={}){
   // Callers cannot supply another origin, repository, or endpoint family.
   if(path!=='/user'&&path!=='/repos/'+REPO&&!path.startsWith('/repos/'+REPO+'/'))throw error('不支援的 GitHub 目的地。');
   const headers={Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'};
   if(this.#token&&!publicOnly)headers.Authorization='Bearer '+this.#token;
   if(body)headers['Content-Type']='application/json';
   const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),this.timeout);
   let response;
   try{
    response=await this.fetch('https://api.github.com'+path,{method,headers,body:body?JSON.stringify(body):undefined,signal:controller.signal,cache:'no-store',credentials:'omit',redirect:'error'});
    if(!response.ok){
     const status=response.status;
     if(status===401)throw error('授權碼無效或可能已過期。請在 GitHub 重新建立 fine-grained token（Repository access 只選 teacher-tutu、Contents 設 Read and write），再回來重新連線。','auth');
     if(status===403||status===404)throw error('無法存取專案，授權碼可能已過期或權限不足。請確認 token 只選取 teacher-tutu，並開啟 Contents：Read and write 權限；若已過期，請重新建立 fine-grained token 後再連線。','permission');
     if(status===409||status===422)throw error('GitHub 已有較新的版本或拒絕這次更新，草稿已保留。請依序處理：1 下載完整備份 JSON；2 按「重新讀取官網」取得最新版；3 把修改補回後再發布。','conflict');
     if(status===429)throw error('GitHub 要求稍後再試。草稿仍保留在此頁面。','rate');
     throw error('GitHub 暫時無法完成要求（'+status+'），請稍後再試。','api');
    }
    return await response.json();
   }catch(e){
    if(e instanceof CmsError)throw e;
    throw error('網路中斷或等待逾時，請確認連線後再試。','network');
   }finally{clearTimeout(timer);}
  }
  async loadSnapshot(){
   const head=await this.request('/repos/'+REPO+'/git/ref/heads/'+BRANCH);
   const file=await this.request('/repos/'+REPO+'/contents/data/site-data.js?ref='+encodeURIComponent(head.object.sha));
   const blob=file.encoding==='base64'?file:await this.request('/repos/'+REPO+'/git/blobs/'+file.sha);
   return {data:parseData(decodeBase64(blob.content)),baseBlob:file.sha,head:head.object.sha};
  }
  async connect(token){
   this.disconnect();
   if(typeof token!=='string'||!token.trim())throw error('請先貼上 GitHub 授權碼。');
   this.#token=token.trim();
   try{
    const user=await this.request('/user');
    if(user.login.toLowerCase()!=='yilong691111')throw error('請使用網站擁有者 yilong691111 的授權碼。','account');
    const repo=await this.request('/repos/'+REPO);
    if(!repo.permissions?.push)throw error('此帳號沒有網站寫入權限。','permission');
    const snapshot=await this.loadSnapshot();return {...snapshot,login:user.login};
   }catch(e){this.disconnect();throw e;}
  }
  async listHistory(limit=20){
   if(!this.connected)throw error('請先連線 GitHub。','auth');
   const count=Math.max(1,Math.min(50,Number(limit)||20));
   const commits=await this.request('/repos/'+REPO+'/commits?path='+encodeURIComponent('data/site-data.js')+'&per_page='+count);
   if(!Array.isArray(commits))throw error('GitHub 回傳的版本紀錄格式不正確。');
   return commits.map(item=>({
    sha:item.sha,
    message:String(item.commit?.message||'').split('\n')[0].slice(0,180),
    date:item.commit?.committer?.date||item.commit?.author?.date||'',
    author:item.commit?.author?.name||item.author?.login||'GitHub 使用者',
    url:item.html_url||REPO_URL+'/commit/'+item.sha
   })).filter(item=>/^[a-f0-9]{40}$/i.test(item.sha));
  }
  async loadVersion(commit){
   if(!this.connected)throw error('請先連線 GitHub。','auth');
   if(typeof commit!=='string'||!/^[a-f0-9]{40}$/i.test(commit))throw error('版本編號不正確。');
   const file=await this.request('/repos/'+REPO+'/contents/data/site-data.js?ref='+encodeURIComponent(commit));
   const blob=file.encoding==='base64'?file:await this.request('/repos/'+REPO+'/git/blobs/'+file.sha);
   return {data:parseData(decodeBase64(blob.content)),baseBlob:file.sha,head:commit};
  }
  async publish(data,baseBlob){
   if(!this.connected)throw error('請先連線 GitHub。','auth');
   if(!baseBlob)throw error('請先讀取官網最新版本。','conflict');
   validateData(data);
   const snapshot=await this.loadSnapshot();
   if(snapshot.baseBlob!==baseBlob)throw error('官網已有新的內容，已停止發布以保護其他修改。請依序處理：1 下載完整備份 JSON；2 按「重新讀取官網」取得最新版；3 把修改補回後再發布。','conflict');
   const prepared=this.assets?await this.assets.prepare(data,snapshot.data):{data,files:[]};
   const js=serializeData(prepared.data),json=JSON.stringify(prepared.data,null,2)+'\n';
   const head=await this.request('/repos/'+REPO+'/git/commits/'+snapshot.head);
   const imageEntries=[];for(const file of prepared.files){const blob=await this.request('/repos/'+REPO+'/git/blobs',{method:'POST',body:{content:file.content,encoding:'base64'}});imageEntries.push({path:file.path,mode:'100644',type:'blob',sha:blob.sha});}
   const jsBlob=await this.request('/repos/'+REPO+'/git/blobs',{method:'POST',body:{content:js,encoding:'utf-8'}});
   const jsonBlob=await this.request('/repos/'+REPO+'/git/blobs',{method:'POST',body:{content:json,encoding:'utf-8'}});
   const tree=await this.request('/repos/'+REPO+'/git/trees',{method:'POST',body:{base_tree:head.tree.sha,tree:[
    {path:'data/site-data.js',mode:'100644',type:'blob',sha:jsBlob.sha},
    {path:'data/site.json',mode:'100644',type:'blob',sha:jsonBlob.sha},...imageEntries
   ]}});
   const commit=await this.request('/repos/'+REPO+'/git/commits',{method:'POST',body:{message:'Update Teacher Tutu content from admin',tree:tree.sha,parents:[snapshot.head]}});
   try{
    await this.request('/repos/'+REPO+'/git/refs/heads/'+BRANCH,{method:'PATCH',body:{sha:commit.sha,force:false}});
   }catch(e){
    if(e.code==='network'||e.code==='api')throw Object.assign(error('GitHub 提交結果尚未確認。請按「確認提交結果」，確認前不要再次發布。','uncertain'),{commit:commit.sha,baseBlob:jsBlob.sha});
    throw e;
   }
   return {commit:commit.sha,baseBlob:jsBlob.sha,data:prepared.data,url:REPO_URL+'/commit/'+commit.sha};
  }
  async deployment(commit){
   if(!/^[\w-]+$/.test(commit))throw error('版本編號不正確。');
   const result=await this.request('/repos/'+REPO+'/actions/runs?head_sha='+encodeURIComponent(commit)+'&per_page=30',{publicOnly:true});
   const run=(result.workflow_runs||[]).find(r=>r.head_sha===commit&&r.name==='pages build and deployment');
   if(!run)return {state:'waiting'};
   const url=typeof run.html_url==='string'&&run.html_url.startsWith(REPO_URL+'/actions/runs/')?run.html_url:REPO_URL+'/actions';
   if(run.status!=='completed')return {state:'building',url};
   return {state:run.conclusion==='success'?'succeeded':'failed',url,conclusion:run.conclusion};
  }
 }
 return {Client,DraftStore,validateData,serializeData,parseData,hydrateDraft,resolveDraft,FESTIVAL_DEFAULTS,validFestivalLink,REPO,BRANCH,REPO_URL,SITE_URL};
});
