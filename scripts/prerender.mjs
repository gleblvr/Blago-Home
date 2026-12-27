// Generate static snapshots using the existing browser renderer.
// Run with Playwright installed: node scripts/prerender.mjs
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile, rm } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
const root = resolve('.');
const origin = 'https://blago-home.co.il';
const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'};
const server = createServer(async (req,res)=>{
  try {
    const url = new URL(req.url,'http://localhost');
    const path = resolve(root,'.'+decodeURIComponent(url.pathname)+(url.pathname.endsWith('/')?'index.html':''));
    if (!path.startsWith(root+sep)) throw Error('Invalid path');
    const body = await readFile(path);
    res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream'});res.end(body);
  } catch {res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const local = 'http://127.0.0.1:'+server.address().port;
let browser;
try {
  browser = await chromium.launch({headless:true});
  // Public Storage media is not needed to render or verify SEO markup.
  // Block browser downloads only; keep original URLs in the generated HTML.
  const publicMedia = url => url.hostname === 'ljundbqybtmcyefgdiix.supabase.co' &&
    /^\/storage\/v1\/object\/public\/(property-photos|property-videos|site-assets)\//.test(url.pathname);
  const mediaUrls = new Set();
  let skippedMedia = 0;
  const skipMedia = async route => {
    mediaUrls.add(route.request().url());
    skippedMedia++;
    await route.abort('blockedbyclient');
  };
  const page = await browser.newPage();
  await page.route(publicMedia, skipMedia);
  // Verify tap targets inside the same viewport as the embedded mobile tour.
  const tour = await browser.newPage({viewport:{width:340,height:500},hasTouch:true});
  for (const lang of ['ru','en','he']) {
    await tour.goto(local+'/tour/mango-v9/?v=3&lang='+lang);
    await tour.locator('#walk').tap();
    await tour.locator('#pad').waitFor({state:'visible'});
    for (const width of [284,324,340,354,394,430,600]) {
      await tour.setViewportSize({width,height:width===394?610:500});
      const gap = await tour.evaluate(()=>{
        const pad = document.querySelector('#pad').getBoundingClientRect();
        const modes = document.querySelector('#modes').getBoundingClientRect();
        for (const btn of document.querySelectorAll('#pad button,#modes button')) {
          const r = btn.getBoundingClientRect();
          if (r.left<0 || r.right>innerWidth || r.top<0 || r.bottom>innerHeight ||
              document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)!==btn)
            throw Error('Unreachable control: '+btn.textContent+' at '+innerWidth);
        }
        return modes.left-pad.right;
      });
      if (gap<8) throw Error('Mango controls overlap: '+lang+' '+width);
    }
    await tour.locator('#plan').tap();
    await tour.locator('#pad').waitFor({state:'hidden'});
  }
  await tour.close();
  console.log('Mango mobile controls verified in all 3 languages');
  const urls = [];
  // Remove obsolete generated property routes before rebuilding.
  await rm(resolve(root,'static'),{recursive:true,force:true});
  await rm(resolve(root,'business/static'),{recursive:true,force:true});
  await page.route('**/rest/v1/website_properties?*', async route => {
    const response = await route.fetch();
    await route.fulfill({response, headers:{...response.headers(),'access-control-allow-origin':'*'}});
  });
  for (const section of ['','business/']) for (const lang of ['he','en','ru']) {
    const source = '/'+section+'?lang='+lang;
    const response = page.waitForResponse(r=>r.url().includes('/rest/v1/website_properties?') && r.request().method()==='GET');
    await page.goto(local+source);
    const data = await response;
    if (!data.ok()) throw Error('Catalog request failed: '+data.status());
    const properties = (await data.json()).filter(p=>p.visible);
    await page.waitForFunction(n=>document.querySelectorAll('#cards article').length===n && (n>0 || !document.querySelector('#cards .loading')),properties.length);
    for (const id of [null,...properties.map(p=>p.id)]) {
      if(id!==null){
        await page.goto(local+source+'&property='+encodeURIComponent(id));
        await page.waitForSelector('main .tour-detail, main .detail');
        if (!(await page.locator('main .tour-gallery, main .gallery').count())) throw Error('Property not rendered: '+id);
      }
      const target = '/'+section+'static/'+lang+'/'+(id===null?'':encodeURIComponent(id)+'/');
      const html = await page.evaluate(({origin,target,source,id,local})=>{
        const clone = document.documentElement.cloneNode(true);
        
        let base=clone.querySelector('base');if(!base){base=document.createElement('base');clone.querySelector('head').prepend(base);}
        base.href='/';
        clone.querySelectorAll('[href],[src]').forEach(n=>{
          if(n===base)return;
          for(const attr of ['href','src'])if(n.hasAttribute(attr)){
            const value=n.getAttribute(attr);
            if(value.startsWith('#')||/^(tel:|mailto:|data:)/i.test(value))continue;
            const u=new URL(value,document.baseURI);
            if(u.origin===local) {
              const lang=u.searchParams.get('lang');
              const property=u.searchParams.get('property');
              if(attr==='href' && ['he','en','ru'].includes(lang) && ['/','/business/'].includes(u.pathname)) n.setAttribute(attr,u.pathname+'static/'+lang+'/'+(property?encodeURIComponent(property)+'/':'')+u.hash);
              else n.setAttribute(attr,u.pathname+u.search+u.hash);
            }
          }
        });
        clone.querySelector('link[rel="canonical"]').href=origin+target;
        clone.querySelectorAll('link[hreflang]').forEach(n=>{n.href=origin+target.replace(/\/static\/(he|en|ru)\//,'/static/'+(n.hreflang==='x-default'?'he':n.hreflang)+'/');});
        if(id!==null){
          const name=clone.querySelector('main h1')?.textContent.trim();
          const description=clone.querySelector('.tour-detail-copy p, .detail-info p')?.textContent.trim();
          const image=[...clone.querySelectorAll('main .tour-gallery img, main .gallery img')].map(n=>new URL(n.getAttribute('src'),origin).href).filter(u=>u.startsWith('https://'));
          const schema={'@context':'https://schema.org','@type':'Apartment','@id':origin+target+'#apartment',url:origin+target,name,description,image,address:{'@type':'PostalAddress',addressLocality:'Eilat',addressCountry:'IL'}};
          const facts=clone.querySelector('.property-features');if(facts)Object.assign(schema,JSON.parse(facts.dataset.featureSchema));
          const node=document.createElement('script');node.type='application/ld+json';node.textContent=JSON.stringify(schema).replaceAll('<','\\u003c');clone.querySelector('head').append(node);
        }
        // Use only data already visible on the rendered page; do not add visible elements.
        const canonical=origin+target;
        const lang=clone.lang;
        const contact=clone.querySelector('.footer-contacts .contact-person');
        const phone=contact?.querySelector('a[href^="tel:"]')?.getAttribute('href')?.slice(4);
        const contactName=contact?.querySelector('[data-i18n="natalie"]')?.textContent.trim();
        const organization={'@type':'Organization','@id':origin+'/#organization',name:'BLAGO home',url:origin+'/'};
        if(phone && contactName) organization.contactPoint={'@type':'ContactPoint',name:contactName,telephone:phone,contactType:'customer service'};
        const meta=clone.querySelector('meta[name="description"]');
        if(id!==null){
          const description=clone.querySelector('.tour-detail-copy p, .detail-info p')?.textContent.trim();
          if(description) meta.content=description;
        }
        const webPage={'@type':id===null?'CollectionPage':'WebPage','@id':canonical+'#webpage',url:canonical,name:clone.querySelector('title').textContent,inLanguage:lang,description:meta.content,isPartOf:{'@id':origin+'/#website'},publisher:{'@id':origin+'/#organization'}};
        if(id===null){
          const items=[...clone.querySelectorAll('#cards article')].map((card,i)=>{
            const link=card.querySelector('a[href]');
            const name=card.querySelector('h3')?.textContent.trim();
            if(!link||!name)return null;
            const url=new URL(link.getAttribute('href'),origin).href;
            return {'@type':'ListItem',position:i+1,url,name};
          }).filter(Boolean);
          webPage.mainEntity={'@type':'ItemList',numberOfItems:items.length,itemListElement:items};
        }else webPage.mainEntity={'@id':canonical+'#apartment'};
        const pageSchema=document.createElement('script');
        pageSchema.type='application/ld+json';
        pageSchema.textContent=JSON.stringify({'@context':'https://schema.org','@graph':[organization,webPage]}).replaceAll('<','\\u003c');
        clone.querySelector('head').append(pageSchema);
        const og=clone.querySelector('meta[property="og:url"]'); if(og) og.content=canonical;
        const ogTitle=clone.querySelector('meta[property="og:title"]'); if(ogTitle) ogTitle.content=webPage.name;
        const ogDescription=clone.querySelector('meta[property="og:description"]'); if(ogDescription) ogDescription.content=meta.content;
        return '<!doctype html>\n'+clone.outerHTML;
      },{origin,target,source,id,local});
      // Include lazy-loaded media which never issued a browser request.
      const sources = await page.locator('img[src], video[src], video[poster], source[src]').evaluateAll(nodes =>
        nodes.flatMap(node => ['src','poster'].filter(attr=>node.hasAttribute(attr)).map(attr=>new URL(node.getAttribute(attr),document.baseURI).href)));
      for(const source of sources) if(publicMedia(new URL(source))) mediaUrls.add(source);
      const dir=resolve(root,'.'+target);
      if(!dir.startsWith(root+sep))throw Error('Invalid output path');
      await mkdir(dir,{recursive:true});await writeFile(resolve(dir,'index.html'),html);
      urls.push(origin+target);
    }
  }
  // Verify actual generated routes, with JavaScript enabled and disabled.
  const nojs = await browser.newContext({javaScriptEnabled:false});
  const raw = await nojs.newPage();
  await raw.route(publicMedia, skipMedia);
  for (const url of urls) {
    const target = new URL(url).pathname;
    await raw.goto(local+target);
    if (await raw.locator('link[rel="canonical"]').getAttribute('href') !== url) throw Error('Bad canonical: '+target);
    const schemaNodes=await raw.locator('script[type="application/ld+json"]').allTextContents();
    const pageGraph=schemaNodes.map(JSON.parse).flatMap(schema=>schema['@graph']||[]).find(node=>node['@id']===url+'#webpage');
    if(!pageGraph || !pageGraph.name || !pageGraph.description || pageGraph.inLanguage!==target.match(/\/static\/(he|en|ru)\//)[1])throw Error('Invalid page metadata: '+target);
    if(/^\/business\/static\/(he|en|ru)\/$/.test(target)){
      const title=await raw.title();
      const description=await raw.locator('meta[name="description"]').getAttribute('content');
      const expected={he:['מגורי עובדים באילת','קבלנים'],en:['Worker accommodation in Eilat','contractors'],ru:['Жильё для рабочих','подрядчиков']}[pageGraph.inLanguage];
      if(!title.includes(expected[0]) || !description?.includes(expected[1]))throw Error('Missing localized corporate SEO metadata: '+target);
    }
    const alternateLinks=await raw.locator('link[hreflang]').evaluateAll(nodes=>nodes.map(node=>({lang:node.hreflang,href:node.href})));
    if(alternateLinks.length!==4 || alternateLinks.some(node=>node.href!==url.replace(/\/static\/(he|en|ru)\//,'/static/'+(node.lang==='x-default'?'he':node.lang)+'/')))throw Error('Invalid hreflang: '+target);
    const detail = target.split('/').filter(Boolean).length > (target.startsWith('/business/')?3:2);
    const selector = detail ? 'main h1' : '#cards article';
    const count = await raw.locator(selector).count();
    if (detail && count!==1) throw Error('Missing detail: '+target);
    if(detail){
      const schemas=await raw.locator('script[type="application/ld+json"]').allTextContents();
      if(!schemas.some(s=>{const v=JSON.parse(s);return v['@type']==='Apartment' && v.name && v.url===url;}))throw Error('Missing apartment schema: '+target);
    }
    const expected = await raw.locator(selector).allTextContents();
    const expectedFacts=await raw.locator('.property-features').allTextContents();
    if(detail){
      const apartment=schemaNodes.map(JSON.parse).find(v=>v['@type']==='Apartment');
      const featureBlock=raw.locator('.property-features');
      const facts=await featureBlock.count()?await featureBlock.getAttribute('data-feature-schema'):null;
      if(facts && Object.entries(JSON.parse(facts)).some(([k,v])=>JSON.stringify(apartment[k])!==JSON.stringify(v)))throw Error('Property feature schema mismatch: '+target);
    }
    const liveResponse = page.waitForResponse(r=>r.url().includes('/rest/v1/website_properties?') && r.request().method()==='GET');
    await page.goto(local+target);
    if (!(await liveResponse).ok()) throw Error('Live catalog failed: '+target);
    await page.waitForFunction(({selector,expected})=>JSON.stringify([...document.querySelectorAll(selector)].map(n=>n.textContent))===JSON.stringify(expected),{selector,expected});
    if(JSON.stringify(await page.locator('.property-features').allTextContents())!==JSON.stringify(expectedFacts))throw Error('Runtime property facts mismatch: '+target);
    if (new URL(page.url()).pathname!==target) throw Error('Unexpected redirect: '+target);
    if (await page.locator('link[rel="canonical"]').getAttribute('href') !== url) throw Error('Runtime canonical mismatch: '+target);
    if (await page.locator('.language-menu-button').count() !== 1 || await page.locator('.language-menu-options').count() !== 1) throw Error('Duplicate language controls: '+target);
    const menu = page.locator('#menu');
    if(await menu.isVisible()){
      await menu.click();
      if(await menu.getAttribute('aria-expanded')!=='true')throw Error('Menu broken: '+target);
      await menu.click();
    }
    const language = target.match(/\/static\/(he|en|ru)\//)[1];
    const next = language==='en'?'ru':'en';
    const switchedResponse = page.waitForResponse(r=>r.url().includes('/rest/v1/website_properties?') && r.request().method()==='GET');
    await page.locator('#language-select').selectOption(next);
    await page.waitForURL(local+target.replace('/static/'+language+'/','/static/'+next+'/'));
    if (!(await switchedResponse).ok()) throw Error('Language catalog request failed: '+target);
  }
  const featureTest=await page.evaluate(()=>{
    const api=window.BLAGO_FEATURES;
    const sample={capacity:6,separate_beds:5,bedrooms:0,bathrooms:1,floor_area_m2:65.5,corporate_min_days:30,amenities:{wifi:true,parking:false}};
    if(api.render({},'ru',true)!==null)return false;
    for(const lang of ['ru','en','he']){
      const a=api.render(sample,lang,true), b=api.render(sample,lang,false);
      const s=JSON.parse(a.dataset.featureSchema);
      if(a.querySelectorAll('li').length!==6||b.querySelectorAll('li').length!==5||a.querySelector('[data-feature-key="parking"]')||s.occupancy.maxValue!==6||s.numberOfBedrooms!==0||('floorSize' in s)||a.querySelector('[data-feature-key="floor_area_m2"]')||s.amenityFeature.length!==1||s.additionalProperty.length!==2||api.legacyAmenities(sample,lang).length!==1)return false;
    }
    return true;
  });
  if(!featureTest)throw Error('Property facts fixture failed');
  await raw.goto(local+'/admin/');
  const expectedAdminFields=['capacity','separate_beds','bedrooms','bathrooms','corporate_min_days','amenity_air_conditioning','amenity_wifi','amenity_kitchen','amenity_washing_machine','amenity_private_entrance','amenity_yard','amenity_parking','amenity_barbecue'];
  for(const field of expectedAdminFields)if(await raw.locator('#editor [name="'+field+'"]').count()!==1)throw Error('Missing property editor field: '+field);
  if(await raw.locator('#editor [name="floor_area_m2"]').count())throw Error('Unexpected floor area field');
  console.log('Verified property editor fields: '+expectedAdminFields.length);
  console.log('Verified localized property facts fixture (3 languages, unknown values omitted)');
  await page.unrouteAll({behavior:'wait'});
  await raw.unrouteAll({behavior:'wait'});
  // Check each unique public media URL once using HEAD, never download its body.
  // Availability warnings do not block an otherwise valid SEO deployment.
  const pendingMedia = [...mediaUrls];
  let mediaFailures = 0;
  await Promise.all(Array.from({length:Math.min(4,pendingMedia.length)},async()=>{
    while(pendingMedia.length){
      const url=pendingMedia.pop();
      try {
        const response=await fetch(url,{method:'HEAD',signal:AbortSignal.timeout(10000)});
        if(!response.ok) throw Error('HTTP '+response.status);
      } catch(error) {
        mediaFailures++;
        console.warn('Media availability warning: '+url+' ('+error.message+')');
      }
    }
  }));
  console.log('Blocked '+skippedMedia+' browser media requests; checked '+mediaUrls.size+' unique URLs via HEAD; warnings: '+mediaFailures);
  await nojs.close();
  console.log('Verified static and interactive routes: '+urls.length);
  const escapeXml=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
  const knownUrls=new Set(urls);
  const sitemapEntries=urls.map(url=>{
    const localized=language=>url.replace(/\/static\/(he|en|ru)\//,'/static/'+language+'/');
    const alternates=['he','en','ru','x-default'].map(language=>{
      const href=localized(language==='x-default'?'he':language);
      if(!knownUrls.has(href))throw Error('Missing alternate URL: '+href);
      return '    <xhtml:link rel="alternate" hreflang="'+language+'" href="'+escapeXml(href)+'"/>';
    });
    return '  <url>\n    <loc>'+escapeXml(url)+'</loc>\n'+alternates.join('\n')+'\n  </url>';
  });
  await writeFile('prerender-sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'+sitemapEntries.join('\n')+'\n</urlset>\n');
  console.log('Generated '+urls.length+' pages');
} finally {await browser?.close();await new Promise(r=>server.close(r));}
