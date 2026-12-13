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
  const page = await browser.newPage();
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
          const node=document.createElement('script');node.type='application/ld+json';node.textContent=JSON.stringify(schema).replaceAll('<','\\u003c');clone.querySelector('head').append(node);
        }
        const og=clone.querySelector('meta[property="og:url"]'); if(og) og.content=origin+target;
        return '<!doctype html>\n'+clone.outerHTML;
      },{origin,target,source,id,local});
      const dir=resolve(root,'.'+target);
      if(!dir.startsWith(root+sep))throw Error('Invalid output path');
      await mkdir(dir,{recursive:true});await writeFile(resolve(dir,'index.html'),html);
      urls.push(origin+target);
    }
  }
  // Verify actual generated routes, with JavaScript enabled and disabled.
  const nojs = await browser.newContext({javaScriptEnabled:false});
  const raw = await nojs.newPage();
  for (const url of urls) {
    const target = new URL(url).pathname;
    await raw.goto(local+target);
    if (await raw.locator('link[rel="canonical"]').getAttribute('href') !== url) throw Error('Bad canonical: '+target);
    const detail = target.split('/').filter(Boolean).length > (target.startsWith('/business/')?3:2);
    const selector = detail ? 'main h1' : '#cards article';
    const count = await raw.locator(selector).count();
    if (detail && count!==1) throw Error('Missing detail: '+target);
    if(detail){
      const schemas=await raw.locator('script[type="application/ld+json"]').allTextContents();
      if(!schemas.some(s=>{const v=JSON.parse(s);return v['@type']==='Apartment' && v.name && v.url===url;}))throw Error('Missing apartment schema: '+target);
    }
    const expected = await raw.locator(selector).allTextContents();
    const liveResponse = page.waitForResponse(r=>r.url().includes('/rest/v1/website_properties?') && r.request().method()==='GET');
    await page.goto(local+target);
    if (!(await liveResponse).ok()) throw Error('Live catalog failed: '+target);
    await page.waitForFunction(({selector,expected})=>JSON.stringify([...document.querySelectorAll(selector)].map(n=>n.textContent))===JSON.stringify(expected),{selector,expected});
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
  await page.unrouteAll({behavior:'wait'});
  await nojs.close();
  console.log('Verified static and interactive routes: '+urls.length);
  await writeFile('prerender-sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(u=>'<url><loc>'+u.replaceAll('&','&amp;')+'</loc></url>').join('\n')+'\n</urlset>\n');
  console.log('Generated '+urls.length+' pages');
} finally {await browser?.close();await new Promise(r=>server.close(r));}
