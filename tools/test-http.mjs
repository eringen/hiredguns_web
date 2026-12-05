import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';

test('deployment health, original assets and audio byte ranges',async()=>{
  const server=spawn(process.execPath,['tools/multiplayer-server.mjs'],{env:{...process.env,PORT:'0'}});
  try{
    const [line]=await once(server.stdout,'data');
    const base='http://127.0.0.1:'+line.toString().trim().split(':').pop();
    assert.deepEqual(await (await fetch(base+'/healthz')).json(),{status:'ok'});
    const page=await fetch(base+'/');
    assert.equal(page.status,200);
    assert.match(await page.text(),/<title>Hired Guns<\/title>/);
    const wav=await fetch(base+'/art/audio/Footstep.wav');
    assert.equal(wav.headers.get('content-type'),'audio/wav');
    assert.equal(wav.headers.get('x-content-type-options'),'nosniff');
    for(const path of ['/isometric.html','/vendor/three/three.module.js','/original.html','/Footstep.pcm','/package.json','/art/..%2f..%2fpackage.json']){
      assert.equal((await fetch(base+path)).status,404,path);
    }
    const full=await fetch(base+'/front.mp3'),bytes=Buffer.from(await full.arrayBuffer());
    const head=await fetch(base+'/front.mp3',{method:'HEAD'});
    assert.equal(Number(head.headers.get('content-length')),bytes.length);
    for(const [range,start,end] of [['bytes=0-31',0,32],['bytes=-16',bytes.length-16,bytes.length],['bytes=100-',100,bytes.length]]){
      const part=await fetch(base+'/front.mp3',{headers:{Range:range}});
      assert.equal(part.status,206);
      assert.equal(part.headers.get('content-range'),`bytes ${start}-${end-1}/${bytes.length}`);
      assert.deepEqual(Buffer.from(await part.arrayBuffer()),bytes.subarray(start,end));
    }
    for(const range of ['bytes=999999999-','bytes=9-1','bytes=-0','bytes=-','bytes=0-1,3-4']){
      assert.equal((await fetch(base+'/front.mp3',{headers:{Range:range}})).status,416,range);
    }
  }finally{server.kill();await once(server,'exit');}
});
