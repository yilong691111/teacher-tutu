const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const cms=require('./github-cms.js');
const content=require('./content-models.js');
const taxonomy=require('./taxonomy.js');
const ids=['38750667','38610942','38431784','38053435','37988109','37958263','37675366'];
const cover=id=>'https://stickershop.line-scdn.net/stickershop/v1/product/'+id+'/LINEStorePC/main.png?v=1';
const read=()=>cms.parseData(fs.readFileSync('data/site-data.js','utf8'));
const oldDraft=()=>{const p=read(); delete p.lineStoreAdditionsRevision;p.lineProducts=p.lineProducts.filter(x=>!ids.includes(x.id)); p.mediaLibrary=p.mediaLibrary.filter(x=>!ids.some(id=>x.image===cover(id)));return p;};
test('shared data has 39 unique products, valid links, official LINE covers and usable tags',()=>{
 const p=read();assert.deepEqual(p,JSON.parse(fs.readFileSync('data/site.json','utf8')));
 assert.equal(p.lineProducts.length,39);assert.equal(new Set(p.lineProducts.map(x=>x.id)).size,39);
 assert.deepEqual(p.lineProducts.slice(0,7).map(x=>x.id),ids);
 for(const x of p.lineProducts.slice(0,7)){
  assert.equal(content.productFromUrl(x.url).id,x.id);
  assert.equal(x.image,cover(x.id));
  assert.equal(x.image,x.sourceImageUrl);
  assert.equal(content.safeImage(x.image),true);
  assert.equal(content.safeImage(x.image.replace(x.id,'12345')),false);
  assert.equal(content.safeImage(x.image.replace('https:', 'http:')),false);
  assert.equal(p.mediaLibrary.filter(y=>y.image===x.image).length,1);
  assert.equal(x.published,true);
  taxonomy.check(x.catalogTags);
 }
 assert.ok(taxonomy.matches(p.lineProducts[5],{character:'藍寶',holiday:'聖誕節'}));
 assert.ok(taxonomy.matches(p.lineProducts[6],{holiday:'世界善良日'}));
 for(const file of ['index.html','admin.html']){
  const html=fs.readFileSync(file,'utf8');
  assert.match(html,/data\/site-data\.js\?v=20261222-line-catalog-v2/);
  assert.match(html,/content-models\.js\?v=20261222-line-catalog-v2/);
 }
});
test('older admin drafts inherit only missing products and cover media, safely and once',()=>{
 const p=read(), d=oldDraft(), custom={...p.lineProducts[0],title:'未發布標題',published:false};
 d.lineProducts.reverse(); d.lineProducts.splice(2,0,custom);
 d.settings.tagline='草稿文字'; d.festivals[0].published=false;
 const snapshot=structuredClone(d);
 const result=cms.hydrateDraft(d,p);
 assert.deepEqual(result.lineProducts.slice(0,6).map(x=>x.id),ids.slice(1));
 assert.deepEqual(result.lineProducts.slice(6),d.lineProducts);
 assert.deepEqual(result.settings,d.settings);assert.deepEqual(result.festivals,d.festivals);
 assert.deepEqual(d,snapshot);
 result.lineProducts.splice(0,1);result.mediaLibrary.pop();
 assert.deepEqual(cms.hydrateDraft(result,p),result);
});
test('existing empty catalogs stay empty; absent older catalogs are inherited',()=>{
 const p=read(), d=oldDraft();delete d.lineProducts;
 assert.deepEqual(cms.hydrateDraft(d,p).lineProducts,p.lineProducts);
 d.lineProducts=[];
 assert.deepEqual(cms.hydrateDraft(d,p).lineProducts,[]);
});
