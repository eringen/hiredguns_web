import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const root=new URL('../build/preview/',import.meta.url);
const original=new URL('../external/original/HiredGunsCD32_DevFiles/',import.meta.url);
const json=async path=>JSON.parse(await readFile(new URL(path,root),'utf8'));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');

test('all sound effects retain original PCM bytes and loop boundaries',async()=>{
  const manifest=await json('art/audio/loops.json');
  assert.equal(Object.keys(manifest).length,42);
  for(const [name,meta] of Object.entries(manifest)){
    const source=await readFile(new URL(meta.source,original));
    assert.equal(hash(source),meta.source_sha256,name);
    let body,header;
    for(let p=12;p+8<=source.length;){
      const tag=source.toString('ascii',p,p+4),length=source.readUInt32BE(p+4);
      if(tag==='BODY') body=source.subarray(p+8,p+8+length);
      if(tag==='VHDR') header=source.subarray(p+8,p+8+length);
      p+=8+length+(length&1);
    }
    const wav=await readFile(new URL(`art/audio/${name}.wav`,root));
    assert.equal(wav.toString('ascii',0,4),'RIFF');
    assert.equal(wav.readUInt16LE(22),1);
    assert.equal(wav.readUInt32LE(24),22050);
    assert.equal(wav.readUInt16LE(34),8);
    assert.deepEqual(wav.subarray(44),Buffer.from(Uint8Array.from(body,v=>v^128)),name);
    assert.equal(meta.samples,body.length);
    assert.equal(meta.start,header.readUInt32BE(0)/22050);
    assert.equal(meta.end,(header.readUInt32BE(0)+header.readUInt32BE(4))/22050);
  }
});

test('nine music tracks come from the original MED modules',async()=>{
  const sources=await json('music-sources.json');
  assert.deepEqual(Object.keys(sources).sort(),['chselect.mp3','death.mp3','front.mp3',...Array.from({length:5},(_,i)=>`static-0${i+1}.mp3`),'world.mp3'].sort());
  for(const [name,meta] of Object.entries(sources)){
    const module=await readFile(new URL(meta.source,original));
    assert.match(module.toString('ascii',0,4),/^MMD[0-3]$/);
    assert.equal(hash(module),meta.source_sha256,name);
    const music=await readFile(new URL(name,root));
    assert.ok(music.length>1000,name);
    assert.equal(hash(music),meta.sha256,name);
  }
});

test('release contains all maps and no obsolete raw or experimental assets',async()=>{
  const files=await readdir(root,{recursive:true});
  assert.equal((await json('levels.json')).length,47);
  assert.equal(files.filter(f=>f.endsWith('.map')).length,47);
  assert.deepEqual(files.filter(f=>/isometric|three|webgl|custom|original\.html|sae|\.pcm$|\.8svx$|\.sfx$|\.ilbm$/i.test(f)),[]);
  assert.deepEqual(files.filter(f=>f.endsWith('.bin')).sort(),['hud-font.bin','view-palette.bin']);
});
