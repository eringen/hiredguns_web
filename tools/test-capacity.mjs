import test from 'node:test';
import assert from 'node:assert/strict';
import {MAX_PLAYERS,hasPlayerCapacity} from './room-capacity.mjs';

test('128-player limit counts active slots across rooms and permits reconnection',()=>{
  assert.equal(MAX_PLAYERS,128);
  const players=Array.from({length:128},()=>({readyState:1}));
  const rooms=new Map(Array.from({length:32},(_,i)=>[i,{peers:players.slice(i*4,i*4+4)}]));
  assert.equal(hasPlayerCapacity(rooms),false);
  assert.equal(hasPlayerCapacity(rooms,players[0]),true,'Replacing an owned socket adds no player');
  assert.equal(hasPlayerCapacity(rooms,{readyState:1}),false,'An unknown socket cannot bypass the cap');
  players[127].readyState=3;
  assert.equal(hasPlayerCapacity(rooms),true,'Disconnected players release capacity');
  rooms.set('empty',{peers:[null,null,null,null]});
  assert.equal(hasPlayerCapacity(rooms),true,'Empty slots do not consume capacity');
  rooms.set('solo',{peers:[{readyState:1},null]});
  assert.equal(hasPlayerCapacity(rooms),false,'The cap applies across all room sizes');
});
