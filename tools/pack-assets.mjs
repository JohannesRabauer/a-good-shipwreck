// Packs the CC0 KayKit models down to what the game uses.
// Usage: node tools/pack-assets.mjs <adventurers repo> <dungeon repo>
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { prune, dedup, resample, quantize, mergeDocuments, unpartition, reorder } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import path from 'node:path';

const [adv, dun] = process.argv.slice(2);
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const chars = path.join(adv, 'addons/kaykit_character_pack_adventures/Characters/gltf');
const advProps = path.join(adv, 'addons/kaykit_character_pack_adventures/Assets/gltf');
const dunProps = path.join(dun, 'addons/kaykit_dungeon_remastered/Assets/gltf');

const KEEP = ['Idle', 'Walking_A', 'Running_A', 'Cheer', 'Interact', 'PickUp', 'Sit_Floor_Idle', 'Sit_Floor_StandUp',
  'Sit_Chair_Idle', 'Lie_Idle', 'Lie_StandUp', 'Use_Item', 'Spellcast_Long', '2H_Ranged_Aiming', 'Hit_A', 'Unarmed_Idle'];

// Disposing an animation alone leaves its samplers holding on to the keyframe data.
const dropAnimation = (a) => {
  for (const ch of a.listChannels()) ch.dispose();
  for (const s of a.listSamplers()) s.dispose();
  a.dispose();
};

const finish = async (doc, out) => {
  await doc.transform(dedup(), prune(), reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 14 }));
  doc.createExtension(EXTMeshoptCompression).setRequired(true)
    .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  await io.write(out, doc);
};

for (const c of ['Mage', 'Rogue', 'Barbarian', 'Knight']) {
  const doc = await io.read(path.join(chars, c + '.glb'));
  for (const n of doc.getRoot().listNodes()) if (n.getMesh() && !n.getSkin()) n.dispose();
  for (const a of doc.getRoot().listAnimations()) if (c !== 'Mage' || !KEEP.includes(a.getName())) dropAnimation(a);
  await doc.transform(resample());
  await finish(doc, `public/models/${c.toLowerCase()}.glb`);
}

const PROPS = ['barrel_large', 'barrel_small', 'box_large', 'box_small', 'chest_gold', 'coin_stack_medium', 'crates_stacked',
  'table_long_tablecloth', 'table_medium', 'stool', 'candle_triple', 'candle_lit', 'plate_food_A', 'plate_food_B', 'bottle_A_brown',
  'bottle_B_green', 'bed_floor', 'rubble_large', 'keg', 'torch_lit', 'trunk_medium_A'];
let all;
const add = async (file, name) => {
  const d = await io.read(file);
  const s = d.getRoot().listScenes()[0];
  const w = d.createNode(name); for (const n of s.listChildren()) w.addChild(n); s.addChild(w);
  for (const a of d.getRoot().listAnimations()) dropAnimation(a);
  if (!all) all = d; else {
    mergeDocuments(all, d);
    const [first, ...rest] = all.getRoot().listScenes();
    for (const r of rest) { for (const n of r.listChildren()) first.addChild(n); r.dispose(); }
  }
};
for (const p of PROPS) await add(path.join(dunProps, p === 'chest_gold' ? p + '.glb' : p + '.gltf.glb'), p);
for (const p of ['arrow', 'arrow_bundle', 'quiver', 'mug_full', 'spellbook_open', 'staff']) await add(path.join(advProps, p + '.gltf'), p);
await all.transform(unpartition());
await finish(all, 'public/models/props.glb');
