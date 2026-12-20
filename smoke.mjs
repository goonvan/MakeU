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
let calls=0,fail=false;
global.fetch=async(url,opts)=>{
  if(url==='https://test.upstash.io'){
    const [cmd,...args]=JSON.parse(opts.body);
    try{return Response.json({result:await db[cmd.toLowerCase()](...args)})}catch(e){console.error(e.message.slice(0,160));throw e}
  }
  if(url.startsWith('https://api.minimax.cn/')){
    calls++;
    if(fail) throw Error("simulated service failure");
    await new Promise(r=>setTimeout(r,320));
    return Response.json({choices:[{message:{content:'ok'}}],data:[{b64_json:'/9j/'}]});
  }
  throw Error('unexpected');
}
const {server}=await import('./server.mjs');
const b=await chromium.launch({channel:'chrome'});
const base='http://127.0.0.1:3851';
const newPage=async()=>{const p=await b.newPage({viewport:{width:375,height:812}});p.setDefaultTimeout(4000);p.on('pageerror',e=>console.log(e.message));p.on('dialog',d=>d.accept());await p.goto(base);return p};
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
 const auth=(action,password)=>real(base+'/api/account',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify({action,username:'试妆用户',password})});
 assert.deepEqual(await a.locator('.mobile button').allTextContents(),['首页','妆容灵感','我的']);
 await a.click('.actions button');
 await a.waitForSelector('.account');
 assert.equal(await a.locator('.methods,.direct').count(),0);
 await login(a,true);
 assert.equal((await auth('login','wrong-password')).status,401);
 assert.equal((await auth('register','different-password')).status,409);
 console.log('registration, incorrect password, duplicate account passed');
 await a.click('.back');
 await a.waitForSelector('.hero');
 await a.locator('.actions button').last().click();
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
 const post=()=>c.request.post(base+'/api/makeup',{headers:{Origin:base},data:{en:false,diagnosis:false,index:2,photo:'data:image/jpeg;base64,/9j/',provider:'MiniMax'}});
 assert.equal((await post()).status(),429);
 await db.del('mu:cooldown');
 fail=true;
 const failed=await post();
 assert.equal(failed.status(),502);
 assert.equal((await failed.json()).remaining,2);
 fail=false;
 console.log('refund passed');
 for(const n of [1,0]){await db.del('mu:cooldown');assert.equal((await (await post()).json()).remaining,n)}
 assert.equal((await (await post()).json()).reason,'daily');
 const grant='mu:unlimited:'+createHash('sha256').update('试妆用户').digest('hex');
 await db.set(grant,'1');
 await db.del('mu:cooldown');
 const unlimited=await post();
 assert.equal(unlimited.status(),200);
 assert.equal((await unlimited.json()).unlimited,true);
 assert.equal((await (await post()).json()).reason,'busy');
 await c.reload();
 await c.locator('.mobile button').last().click();
 await c.getByText(/不限次数/).waitFor();
 await c.locator('.mobile button').first().click();
 await c.click('.actions button');
 await c.getByText(/不限次数/).waitFor();
 await db.del(grant);
 assert.equal((await (await post()).json()).reason,'daily');
 console.log('private unlimited grant, cooldown, profile, revocation passed');
 await c.click('.back');await c.locator('.mobile button').last().click();await c.click('.signout');
 await c.waitForSelector('.submit-account');assert.equal((await post()).status(),401);
 console.log('cooldown, daily cap, logout passed');
}finally{await b.close();server.close();db.disconnect()}
