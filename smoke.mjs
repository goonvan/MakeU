import {looks, trendingIds,classicIds} from "./looks.mjs";
import Redis from 'ioredis-mock';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
const db=new Redis();
process.env.MINIMAX_API_KEY='dummy-test';
process.env.UPSTASH_REDIS_REST_URL='https://test.upstash.io';
process.env.UPSTASH_REDIS_REST_TOKEN='dummy-test';
process.env.PORT='3851';
const real=fetch;
let fixture;
let calls=0,fail=false,brief='',reviewed=false;
global.fetch=async(url,opts)=>{
  if(url==='https://test.upstash.io'){
    const [cmd,...args]=JSON.parse(opts.body);
    try{return Response.json({result:await db[cmd.toLowerCase()](...args)})}catch(e){console.error(e.message.slice(0,160));throw e}
  }
  if(url.startsWith('https://api.minimax.cn/')){
    calls++;
    if(fail) throw Error("simulated service failure");
    await new Promise(r=>setTimeout(r,320));
    if(url.endsWith('/chat/completions')){
      const content=JSON.parse(opts.body).messages[0].content;
      if(content.length===3)reviewed=true;
      if(content[0].text.includes('salon stylist'))return Response.json({choices:[{message:{content:JSON.stringify({praise:'lovely',advice:'tips',plan:'plan'})}}]});
    } else {brief=opts.body.get('prompt');assert.equal(opts.body.get('size'),'1080x1080');}
    return Response.json({choices:[{message:{content:'ok'}}],data:[{b64_json:fixture.split(',')[1]}]});
  }
  throw Error('unexpected');
}
const {server}=await import('./server.mjs');
const b=await chromium.launch({channel:'chrome'});
const base='http://127.0.0.1:3851';
const newPage=async()=>{const p=await b.newPage({viewport:{width:375,height:812}});p.setDefaultTimeout(10000);p.on('pageerror',e=>console.log(e.message));p.on('dialog',d=>d.accept());await p.goto(base);return p};
const login=async(p,reg=false)=>{
 if(reg)await p.click('.switch-account');
 await p.fill('[name=username]','试妆用户');
 await p.fill('[name=password]','local-test-fake');
 if(reg) await p.fill('[name=repeat]','local-test-fake');
 await p.click('.submit-account');
 await p.waitForSelector('.direct');
};
try{
 assert.equal((await real(base+'/api/makeup')).status,401);
 const a=await newPage();
 fixture=await a.evaluate(async()=>{
   const img=new Image();img.src='./0.webp';await img.decode();
   const canvas=document.createElement('canvas');canvas.width=canvas.height=1080;
   canvas.getContext('2d').drawImage(img,0,0,1080,1080);
   return canvas.toDataURL('image/jpeg',.9);
 });
 const auth=(action,password)=>real(base+'/api/account',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify({action,username:'试妆用户',password})});
 assert.deepEqual(await a.locator('.mobile button').allTextContents(),['首页','妆容灵感','我的']);
 assert.deepEqual(await a.locator('.grid .look b').allTextContents(),trendingIds.map(i=>looks[i][0]));
 await a.locator('.grid .heart').last().click();
 await a.locator('.mobile button').nth(1).click();
 await a.locator('.chips button').nth(2).click();
 assert.equal(await a.locator('.grid .look').count(),classicIds.length);
 await a.locator('.chips button').nth(1).click();
 assert.equal(await a.locator('.grid .look').count(),10);
 await a.locator('.mobile button').last().click();
 assert.equal(await a.locator('.grid .look b').innerText(),looks[15][0]);
 await a.locator('.mobile button').first().click();
 await a.click('.actions button');
 await a.waitForSelector('.account');
 assert.equal(await a.locator('.methods,.direct').count(),0);
 await login(a,true);
 assert.equal((await auth('login','wrong-password')).status,401);
 assert.equal((await auth('register','different-password')).status,409);
 console.log('registration, incorrect password, duplicate account passed');
 await a.click('.back');
 await a.waitForSelector('.hero');
 await a.locator('.grid .look').last().click();
 await a.waitForSelector('.direct select');
 assert.equal(await a.locator('.direct select').inputValue(),'15');
 assert.equal(await a.locator('.direct select option').count(),16);
 for(const i of [...trendingIds,...classicIds]){
   await a.selectOption('.direct select',String(i));
   assert.equal(await a.locator('.look-detail strong').innerText(),looks[i][0]);
 }
 await a.click('.back');
 await a.locator('.makeup-menu').waitFor();
 await a.click('.back');
 await a.locator('.actions button').last().click();
 await a.locator('.makeup-menu button').first().click();
 await a.waitForSelector('.direct select');
 await a.click('.back');
 await a.locator('.makeup-menu button').last().click();
 await a.setInputFiles('input[type=file]','public/0.webp');
 await a.click('.start-makeup');
 await a.waitForSelector('[role=progressbar]');
 const bar=a.getByRole('progressbar');
 assert(Number(await bar.getAttribute('aria-valuenow'))<100);
 await a.waitForSelector('[role=progressbar][aria-valuenow="100"]');
 await a.waitForSelector('.cloud p');
 assert.equal(calls,2);
 console.log('MiniMax only, progress, results');
 const c=await newPage();await c.click('.actions button');await login(c);
 await c.waitForFunction(()=>document.querySelector('.allowance strong')?.textContent.includes('2'));
 console.log('shared quota');
 const post=(index=2)=>c.request.post(base+'/api/makeup',{headers:{Origin:base},data:{en:false,diagnosis:false,index,photo:fixture,provider:'MiniMax'}});
 assert.equal((await post()).status(),429);
 await db.del('mu:cooldown');
 fail=true;
 const failed=await post();
 assert.equal(failed.status(),502);
 assert.equal((await failed.json()).remaining,2);
 fail=false;
 console.log('refund passed');
 for(const n of [1,0]){
   await db.del('mu:cooldown');
   const i=n?6:15;
   assert.equal((await (await post(i)).json()).remaining,n);
   assert(brief.includes(looks[i][2]));
 }
 console.log('10 featured looks, 6 classics, likes and MiniMax presets passed');
 assert.equal((await (await post()).json()).reason,'daily');
 const grant='mu:unlimited:'+createHash('sha256').update('试妆用户').digest('hex');
 await db.set(grant,'1');
 await db.del('mu:cooldown');
 const unlimited=await post();
 assert.equal(unlimited.status(),200);
 assert.equal((await unlimited.json()).unlimited,true);
 assert.equal((await (await post()).json()).reason,'busy');
 await c.reload();
 await c.click(".back");
 await c.locator('.mobile button').last().click();
 await c.getByText(/不限次数/).waitFor();
 await c.locator('.mobile button').first().click();
 await c.click('.actions button');
 await c.getByText(/不限次数/).waitFor();
 await db.del('mu:cooldown');
 await c.setInputFiles('#photo-picker','public/0.webp');
 await c.click('.start-makeup');
 await c.waitForSelector('.hair-result');
 assert.equal(await c.locator('.hair-result img').evaluate(img=>img.naturalWidth),1080);
 assert(brief.includes('在原照片上局部修改头发') && reviewed);
 assert.equal(await c.locator('.hair-result h4').count(),3);
 await c.getByText('原发型',{exact:true}).click();
 await c.waitForSelector('.hair-result img[alt="原发型"]');
 await c.getByText('自定义',{exact:true}).click();
 const select=name=>c.getByRole('button',{name,exact:true}).click();
 assert.equal(await c.getByText('卷度').count(),0);
 for(const name of ['锁骨','卷发','水波纹','高层次','八字刘海','可可棕','中浅','冷调','挂耳染','玫瑰粉'])await select(name);
 assert(await c.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await db.del('mu:cooldown');
 await c.click('.start-makeup');
 await c.waitForSelector('.hair-result');
 for(const value of ['Collarbone','S waves','High layers','Curtain bangs','Cocoa brown','Medium light','Cool','Behind the ears','Rose'])assert(brief.includes(value));
 assert(!brief.includes('ONLY makeup'));
 await db.del('mu:cooldown');
 const invalid=await c.request.post(base+'/api/makeup',{headers:{Origin:base},data:{en:false,diagnosis:false,index:0,photo:fixture,provider:'MiniMax',hair:{mode:'custom',bangs:'untrusted'}}});
 assert.equal(invalid.status(),400);
 console.log('navigation, hair recommendation, comparison, all custom settings, validation passed');
 await db.del(grant);
 assert.equal((await (await post()).json()).reason,'daily');
 console.log('private unlimited grant, cooldown, profile, revocation passed');
 await c.click('.back');await c.locator('.mobile button').last().click();await c.click('.signout');
 await c.waitForSelector('.submit-account');assert.equal((await post()).status(),401);
 console.log('cooldown, daily cap, logout passed');
}finally{await b.close();server.close();db.disconnect()}
