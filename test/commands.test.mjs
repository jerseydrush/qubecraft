import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parse,accepts,isPublic,cuboid,modes} from '../src/app/command-syntax.mjs';
test('command parser canonicalizes teleport aliases without lowercasing arguments',()=>{
 const c=parse('/TeLePoRt  "My Player" ~ ~3 ~');
 assert.equal(c.head,'tp');assert.equal(c.source,'teleport');
 assert.deepEqual(c.tokens,['My Player','~','~3','~']);
 assert.deepEqual(parse('/give @s "Oak Planks" 16').tokens,['@s','Oak Planks','16']);
 assert.equal(parse('/give "unclosed'),null);
 assert.equal(parse('/fill\n0 0 0'),null);
 assert.equal(parse('/say '+ 'x'.repeat(513)),null);
});
test('permissions keep readable commands but block mutations in a no-cheats world',()=>{
 for(const command of ['/help','/list','/seed','/time query daytime','/gamerule pvp','/difficulty'])assert(isPublic(parse(command)));
 for(const command of ['/teleport 1 2 3','/give dirt','/time set night','/gamemode c','/setblock 0 2 0 dirt','/fill 0 2 0 2 2 0 dirt','/gamerule pvp true'])assert(!accepts(parse(command),false));
 assert(accepts(parse('/gamemode adventure'),true));assert.equal(modes.adventure,'adventure');
 assert(!accepts(parse('/prototype'),true));
});
test('bounded fill accepts all inclusive corners, reversed, and rejects unsafe volumes',()=>{
 assert.deepEqual(cuboid([2,-4,3],[0,-4,2],4096),{min:[0,-4,2],max:[2,-4,3],length:6});
 assert.equal(cuboid([0,0,0],[16,16,16],4096),null);
 assert.equal(cuboid([0,0,0],[1.5,5,5],4096),null);
 assert.equal(cuboid([0,0],[2,2],4096),null);
});
