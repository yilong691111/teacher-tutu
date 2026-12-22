'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const BOOTSTRAP=structuredClone(window.TUTU_BOOTSTRAP||{settings:{},gallery:[],news:[]});
const draftStore=new window.TutuGitHub.DraftStore(localStorage);
let draftBaseBlob=draftStore.read()?.baseBlob||null;
let site=window.TutuGitHub.hydrateDraft(loadLocal(),BOOTSTRAP)||structuredClone(BOOTSTRAP), pendingDelete=null;
const clean=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeImg=s=>/^assets\/(?:works\/[\w-]+|[\w-]+)\.(?:webp|jpe?g|png)$/.test(s||'')||/^data:image\/(?:webp|png|jpeg);base64,/i.test(s||'')||window.TutuContent?.isLineStoreCover(s)?s:'assets/tutu-hero.webp';
const toast=(message,err=false)=>{const el=$('#alert');el.textContent=message;el.classList.toggle('error',err);if(message)setTimeout(()=>{if(el.textContent===message)el.textContent=''},5000);};
const saveLocal=()=>{
 let saved=true;
 try{draftStore.save(site,draftBaseBlob);}catch{saved=false;}
 const warning=document.querySelector('#draft-storage-warning');
 if(warning){warning.hidden=saved;warning.textContent=saved?'':'瀏覽器無法儲存這份草稿（可能已滿）。修改仍留在此頁，請先下載 JSON 備份或完成發布，再關閉頁面。';}
 window.dispatchEvent(new CustomEvent('tutu:draft',{detail:{saved}}));return saved;
};
function saveFormDraft(formId){
 let saved=saveLocal();
 if(window.TutuFormDrafts){window.TutuFormDrafts.saved(formId);if(!saved)saved=saveLocal();}
 return saved;
}
function beginEditorSave(formId){return window.TutuFormDrafts?.beginSave(formId)||window.TutuFormBuffers?.lockForm(document.getElementById(formId))||(()=>{});}
function loadLocal(){return draftStore.read()?.data||null}
const pages={coloring:'著色本管理',reports:'特別報導管理',media:'圖片素材庫',categories:'分類管理',overview:'管理總覽',gallery:'作品相簿管理',products:'LINE 貼圖作品管理',characters:'人物夥伴管理',news:'公告管理',festivals:'節慶系列管理',settings:'首頁編輯',publish:'發布與備份'};
function showPage(p){if(window.TutuFormDrafts?.canLeave()===false)return false;$$('.page').forEach(e=>e.hidden=e.id!=='page-'+p);$$('.side nav button').forEach(e=>e.classList.toggle('selected',e.dataset.page===p));$('#page-title').textContent=pages[p]||'';if(p==='gallery')renderWorks();if(p==='news')renderNews();if(p==='festivals')renderFestival();if(p==='settings')renderSettings();if(p==='publish')renderPublishChecks();window.TutuReportsAdmin?.open(p);window.TutuCollectionsAdmin?.open(p);window.TutuColoringAdmin?.open(p);window.TutuBulkAdmin?.open(p);window.TutuMediaAdmin?.open(p);return true;}
function render(){const w=site.gallery||[],n=site.news||[];$('#stat-works').textContent=w.length;$('#stat-published').textContent=w.filter(x=>x.published!==false).length;$('#stat-news').textContent=n.length;$('#stat-categories').textContent=new Set(w.map(x=>x.category).filter(Boolean)).size;$('#mini-gallery').innerHTML=w.slice(0,18).map(x=>`<img src="${safeImg(x.image)}" alt="${clean(x.title)}">`).join('');renderWorks();renderNews();renderSettings();renderFestival();window.TutuReportsAdmin?.render();window.TutuCollectionsAdmin?.render();window.TutuColoringAdmin?.render();window.TutuBulkAdmin?.renderCategories();window.TutuMediaAdmin?.render();}
function renderWorks(){if(window.TutuBulkAdmin)return window.TutuBulkAdmin.renderWorks();const q=($('#admin-work-search')?.value||'').trim().toLowerCase();const rows=(site.gallery||[]).filter(x=>(x.title||'').toLowerCase().includes(q));$('#works-table').innerHTML=rows.map(x=>`<tr><td><img src="${safeImg(x.image)}" alt=""></td><td>${clean(x.title)}<small style="display:block;color:#8798ad">${clean(x.series)}</small></td><td>${clean(x.category)}</td><td><span class="status ${x.published===false?'off':''}">${x.published===false?'已隱藏':'展示中'}</span></td><td><button data-work-edit="${clean(x.id)}">編輯</button><button data-work-delete="${clean(x.id)}">刪除</button></td></tr>`).join('');$$('[data-work-edit]').forEach(b=>b.onclick=()=>editWork(b.dataset.workEdit));$$('[data-work-delete]').forEach(b=>b.onclick=()=>askDelete('works',b.dataset.workDelete));}
function editWork(id){
 if(window.TutuFormDrafts?.canOpen('work-form')===false)return false;
 const w=(site.gallery||[]).find(x=>x.id===id);
 $('#work-id').value=w?.id||'';$('#work-existing-image').value=w?.image||'';$('#work-title').value=w?.title||'';$('#work-category').value=w?.category||'萬聖節';$('#work-series').value=w?.series||'塗塗的日常';$('#work-description').value=w?.description||'';$('#work-published').checked=w?.published!==false;$('#work-featured').checked=w?.featured===true;$('#work-file').value='';
 const preview=$('#work-image-preview');if(preview){preview.src=safeImg(w?.image||'');preview.hidden=!w?.image;}
 window.TutuTagsAdmin?.fill('work',w||{});
 $('#work-form-heading').textContent=w?'編輯作品':'新增作品';$('#work-form').hidden=false;window.TutuFormDrafts?.begin('work-form',w?.id||'');$('#work-form').scrollIntoView({behavior:'smooth',block:'start'});return true;
}
function renderNews(){$('#news-table').innerHTML=(site.news||[]).map(x=>`<tr><td>${clean(x.date)}</td><td>${clean(x.title)}</td><td>${clean(x.category)}</td><td><span class="status ${x.published===false?'off':''}">${x.published===false?'已隱藏':'展示中'}</span></td><td><button data-news-edit="${clean(x.id)}">編輯</button><button data-news-delete="${clean(x.id)}">刪除</button></td></tr>`).join('');$$('[data-news-edit]').forEach(b=>b.onclick=()=>editNews(b.dataset.newsEdit));$$('[data-news-delete]').forEach(b=>b.onclick=()=>askDelete('news',b.dataset.newsDelete));}
function editNews(id){
 if(window.TutuFormDrafts?.canOpen('news-form')===false)return false;
 const n=(site.news||[]).find(x=>x.id===id);$('#news-id').value=n?.id||'';$('#news-title').value=n?.title||'';$('#news-date').value=n?.date||new Date().toLocaleDateString('en-CA');$('#news-category').value=n?.category||'網站公告';$('#news-body').value=n?.body||'';$('#news-published').checked=n?.published!==false;$('#news-form-heading').textContent=n?'編輯公告':'新增公告';$('#news-form').hidden=false;window.TutuFormDrafts?.begin('news-form',n?.id||'');$('#news-form').scrollIntoView({behavior:'smooth',block:'start'});return true;
}
function renderSettings(){window.TutuHomepageText?.fill(document,site.settings||{},window.TutuMedia?.catalog(site)||[]);window.TutuFormDrafts?.begin('settings-form','');}
const festivalFields={festivalTitle:'title',festivalSubtitle:'subtitle',festivalDescription:'description',festivalTags:'tags',festivalImageAlt:'image-alt',festivalButtonText:'button-text',festivalButtonLink:'button-link'};
let festivalPreviewUrl=null;
function releaseFestivalPreview(){if(festivalPreviewUrl){URL.revokeObjectURL(festivalPreviewUrl);festivalPreviewUrl=null;}}
function renderFestival(){window.TutuFestivalsAdmin?.render();}
function checkFestivalFile(file){if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw new Error('只支援 PNG、JPG、WEBP');if(file.size>15*1024*1024)throw new Error('原始圖片請勿超過 15 MB');}
function askDelete(kind,id){pendingDelete={kind,id};$('#confirm-dialog').showModal();}
function uniqueId(prefix,list){let i=Date.now().toString(36),id=prefix+i;while(list.some(x=>x.id===id)){i+='x';id=prefix+i}return id;}
function compressImage(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(new Error('圖片讀取失敗'));reader.onload=()=>{const img=new Image();img.onerror=()=>reject(new Error('圖片格式無法處理'));img.onload=()=>{const max=1400,scale=Math.min(1,max/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));c.getContext('2d').drawImage(img,0,0,c.width,c.height);resolve(c.toDataURL('image/webp',.86));};img.src=reader.result;};reader.readAsDataURL(file);}).then(image=>window.TutuImageStore?window.TutuImageStore.stage(image):image);}
function download(name,text,type='text/plain;charset=utf-8'){const b=new Blob([text],{type}),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);}
async function exportJS(){try{if(window.TutuImageStore&&(await window.TutuImageStore.pending(site)).files.length){toast('這份草稿有尚未發布的獨立圖檔或著色本 PDF，請使用「發布到官網」或下載包含圖片的完整備份。',true);return;}download('site-data.js','window.TUTU_BOOTSTRAP = '+JSON.stringify(site,null,2)+';\n','text/javascript;charset=utf-8');toast('site-data.js 已下載。請覆蓋 GitHub 的 data/site-data.js。');}catch(err){toast(err.message,true);}}
async function exportJSON(){try{const data=window.TutuImageStore?await window.TutuImageStore.backup(site):site;download('teacher-tutu-backup.json',JSON.stringify(data,null,2),'application/json;charset=utf-8');try{localStorage.setItem(BACKUP_KEY,String(Date.now()));}catch{}renderPublishChecks();toast('完整備份已下載，包含這份草稿使用的圖片與著色本 PDF。');}catch(err){toast('備份未完成：'+err.message,true);}}
function parseImported(text,name){if(name.toLowerCase().endsWith('.json'))return JSON.parse(text);const m=text.match(/window\.TUTU_BOOTSTRAP\s*=\s*([\s\S]*?)\s*;?\s*$/);if(!m)throw new Error('找不到 TUTU_BOOTSTRAP 資料');return JSON.parse(m[1].replace(/;\s*$/,''));}
$$('.side nav button').forEach(b=>b.onclick=()=>showPage(b.dataset.page));
$$('[data-jump]').forEach(b=>b.onclick=()=>{if(!showPage(b.dataset.jump))return;if(b.dataset.jump==='gallery')editWork();if(b.dataset.jump==='news')editNews();});
$('#new-work').onclick=()=>editWork();$('#cancel-work').onclick=()=>{if(window.TutuFormDrafts?.canOpen('work-form')!==false)$('#work-form').hidden=true;};$('#admin-work-search').addEventListener('input',renderWorks);
$('#work-form').addEventListener('submit',async e=>{
 e.preventDefault();const button=$('#work-form button[type="submit"]');if(button.disabled)return;button.disabled=true;let release=()=>{};
 try{
  release=beginEditorSave('work-form');
  const id=$('#work-id').value||uniqueId('w',site.gallery||[]),fields={id,title:$('#work-title').value.trim(),category:$('#work-category').value,series:$('#work-series').value.trim(),description:$('#work-description').value.trim(),published:$('#work-published').checked,featured:$('#work-featured').checked};
  if(window.TutuTagsAdmin)fields.catalogTags=window.TutuTagsAdmin.read('work');
  const file=$('#work-file').files[0];let image=$('#work-existing-image').value;
  if(file){checkFestivalFile(file);image=await (window.TutuFormDrafts?.imageFor(file)||compressImage(file));}if(!image)throw new Error('新增作品必須選擇圖片');fields.image=image;
  const list=(site.gallery||[]).slice(),index=list.findIndex(x=>x.id===id),obj={...(index>=0?list[index]:{}),...fields};if(index>=0)list[index]=obj;else list.unshift(obj);
  window.TutuGitHub.validateData({...site,gallery:list});site.gallery=list;$('#work-id').value=id;$('#work-existing-image').value=image;$('#work-file').value='';
  const saved=saveFormDraft('work-form');if(saved)$('#work-form').hidden=true;render();toast(saved?'作品已儲存在草稿。預覽後可發布到官網。':'修改目前只保留於此頁面，請先下載備份或完成發布。',!saved);
 }catch(err){toast(err.message,true);}finally{release();button.disabled=false;}
});
$('#new-news').onclick=()=>editNews();$('#cancel-news').onclick=()=>{if(window.TutuFormDrafts?.canOpen('news-form')!==false)$('#news-form').hidden=true;};
$('#news-form').addEventListener('submit',e=>{
 e.preventDefault();try{
  const list=(site.news||[]).slice(),id=$('#news-id').value||uniqueId('n',list),obj={...(list.find(item=>item.id===id)||{}),id,title:$('#news-title').value.trim(),date:$('#news-date').value,category:$('#news-category').value,body:$('#news-body').value.trim(),published:$('#news-published').checked};
  const index=list.findIndex(x=>x.id===id);if(index>=0)list[index]=obj;else list.unshift(obj);window.TutuGitHub.validateData({...site,news:list});site.news=list;$('#news-id').value=id;
  const saved=saveFormDraft('news-form');if(saved)$('#news-form').hidden=true;render();toast(saved?'公告已儲存在草稿。':'公告目前只保留於此頁面，請先下載備份或完成發布。',!saved);
 }catch(err){toast(err.message,true);}
});
$('#settings-form').addEventListener('submit',e=>{
 e.preventDefault();try{const settings={...(site.settings||{}),...window.TutuHomepageText?.read(document)};window.TutuGitHub.validateData({...site,settings});site.settings=settings;const saved=saveFormDraft('settings-form');render();toast(saved?'首頁編輯已儲存在草稿。':'設定目前只保留於此頁面，請先下載備份或完成發布。',!saved);}catch(err){toast(err.message,true);}
});
$('#festival-gallery-image')?.addEventListener('change',e=>{
 const w=(site.gallery||[]).find(w=>w.id===e.target.value);if(!w)return;
 releaseFestivalPreview();$('#festival-file').value='';$('#festival-cover-work-id').value=w.id;$('#festival-current-image').value=w.image;$('#festival-image-preview').src=safeImg(w.image);$('#festival-image-preview').hidden=false;$('#festival-image-alt').value=w.title;
});
$('#festival-file')?.addEventListener('change',e=>{
 releaseFestivalPreview();const file=e.target.files[0];
 if(!file){$('#festival-image-preview').src=safeImg($('#festival-current-image').value);return;}
 try{checkFestivalFile(file);festivalPreviewUrl=URL.createObjectURL(file);$('#festival-image-preview').src=festivalPreviewUrl;$('#festival-image-preview').hidden=false;$('#festival-gallery-image').value='';}
 catch(err){e.target.value='';$('#festival-image-preview').src=safeImg($('#festival-current-image').value);toast(err.message,true);}
});
$('#cancel-delete').onclick=()=>{$('#confirm-dialog').close();pendingDelete=null;};
$('#confirm-delete').onclick=()=>{if(!pendingDelete)return;const {kind,id}=pendingDelete;const key=kind==='works'?'gallery':'news';site[key]=(site[key]||[]).filter(x=>x.id!==id);saveLocal();render();toast('已從本機草稿刪除。');$('#confirm-dialog').close();pendingDelete=null;};
$('#export-js').onclick=exportJS;$('#export-json').onclick=exportJSON;
$('#import-data').onclick=async()=>{const f=$('#import-file').files[0];if(!f){toast('請先選擇 site-data.js 或備份 JSON',true);return;}try{let data=parseImported(await f.text(),f.name);if(window.TutuImageStore)data=await window.TutuImageStore.restore(data);if(window.TutuFormDrafts?.importBackup(data))return;window.TutuGitHub.validateData(data);if(!data||!Array.isArray(data.gallery)||!Array.isArray(data.news)||typeof data.settings!=='object')throw new Error('資料格式不正確');site=data;saveLocal();render();toast('資料已匯入並存成本機草稿。');}catch(err){toast('匯入失敗：'+err.message,true)}};
$('#reset-bootstrap').onclick=()=>{site=structuredClone(BOOTSTRAP);saveLocal();render();toast('已還原為目前網站內建資料。');};
$('#clear-local').onclick=()=>{if(confirm('確定清除這台裝置的本機草稿？')){draftStore.clear();draftBaseBlob=null;site=structuredClone(BOOTSTRAP);render();window.dispatchEvent(new CustomEvent('tutu:draft',{detail:{saved:true}}));toast('本機草稿已清除。');}};
render();
if(pages[location.hash.slice(1)])showPage(location.hash.slice(1));

const BACKUP_KEY='teacher-tutu-last-backup-at';
function backupReminder(){
 try{
  const last=Number(localStorage.getItem(BACKUP_KEY)||0);
  if(!last)return '尚未記錄備份時間，發布前建議先下載完整備份 JSON';
  const days=Math.floor((Date.now()-last)/86400000);
  return days>=7?`上次備份已是 ${days} 天前，建議重新下載完整備份 JSON`:`上次備份：${new Date(last).toLocaleDateString('zh-TW')}`;
 }catch{return '發布前建議先下載完整備份 JSON';}
}
function renderPublishChecks(){
 const products=site.lineProducts||[],news=site.news||[];
 const productUrlOk=p=>{try{return window.TutuContent.productFromUrl(p.url).id===p.id;}catch{return false;}};
 const checks=[
  ['LINE 商店網址',/^https:\/\//.test(site.settings?.lineUrl||'')],
  ['品牌故事已填寫',Boolean((site.settings?.storyText||'').trim())],
  ['至少 1 則公開消息',news.some(n=>n.published!==false)],
  ['至少 9 件公開作品',(site.gallery||[]).filter(w=>w.published!==false).length>=9],
  ['作品都有標題',(site.gallery||[]).every(w=>Boolean((w.title||'').trim()))],
  ['沒有重複作品 ID',new Set((site.gallery||[]).map(w=>w.id)).size===(site.gallery||[]).length],
  ['沒有重複 LINE 貼圖 ID',new Set(products.map(p=>p.id)).size===products.length],
  ['LINE 貼圖連結與編號一致',products.every(productUrlOk)],
  ['LINE 貼圖都有封面圖',products.every(p=>Boolean((p.image||'').trim()))],
  ['公開 LINE 貼圖都有名稱',products.filter(p=>p.published!==false).every(p=>Boolean((p.title||'').trim()))],
  ['公告日期格式正確（YYYY-MM-DD）',news.every(n=>/^\d{4}-\d{2}-\d{2}$/.test(n.date||'')&&!Number.isNaN(Date.parse(n.date)))],
  [backupReminder(),(()=>{try{const last=Number(localStorage.getItem(BACKUP_KEY)||0);return last>0&&(Date.now()-last)<7*86400000;}catch{return false;}})()]
 ];
 const el=document.querySelector('#publish-checks');if(el)el.innerHTML=checks.map(([t,ok])=>`<div class="check-item ${ok?'ok':'warn'}"><b>${ok?'✓':'!'}</b><span>${t}</span></div>`).join('');
}
function previewDraft(anchor=''){if(window.TutuFormDrafts?.allowPreview()===false)return;if(!saveLocal()){toast('草稿未能儲存，請先下載備份；暫時無法開啟完整預覽。',true);return;}window.open(window.TutuPublishReview.previewUrl(typeof anchor==='string'?anchor:''),'_blank','noopener');}
document.querySelector('#preview-draft')?.addEventListener('click',previewDraft);
document.querySelector('#preview-publish')?.addEventListener('click',previewDraft);
document.querySelector('#preview-festival')?.addEventListener('click',()=>previewDraft('series'));

window.TutuResponsiveImages?.start(document,{site:()=>site,draft:true});
