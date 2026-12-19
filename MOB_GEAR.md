# Undead loadouts

Skeleton variants always carry a bow. Drowned zombies carry a trident with a base chance of **30%**. Ordinary zombies do not roll equipment. The chance of an outfit, enchantments, and dropping each actually equipped piece come from CONFIG in src/world/mob-gear.js:

| Difficulty | Any armor | Enchant each piece or weapon | Drop per equipped item |
| --- | ---: | ---: | ---: |
| Peaceful | 0% | 0% | 0% |
| Easy | 10% | 12% | 8.5% |
| Normal | 23% | 24% | 10.5% |
| Hard / Hardcore | 36% | 38% | 13% |

An enchanted item adds 2 percentage points to its own drop chance. Hard or Hardcore can roll a rare diamond outfit. The default outfit rolls at least one slot, rolls each remaining slot independently (40%), and can roll a full set outright (12%). Initial remaining durability and the exact drop value are between 10% and 70%, rounded inwards to valid item durability.

Armor supports Protection and Unbreaking. Bows may have Power or Flame; tridents may have Sharpness or Loyalty. Power and Sharpness increase damage, Flame applies fire on unblocked hits, and Loyalty returns a thrown mob trident to the mob instead of leaving it behind. Only the actual equipment item rolled on death is collectible; mob-fired arrows and tridents remain non-loot projectiles. Head/chest/leg/boot meshes render with animated glint when enchanted.

Loadouts add an optional qcUndeadLoadout field to saved vanilla mobs, and the existing /ws 1.5 actors packet gains an optional trailing field. A legacy skeleton still has a bow and a legacy recorded armed drowned still has a trident. Item IDs and existing inventory durability and enchanted item formats are unchanged. Legacy source logs may mention the pre-loadout fixed 25% trident drop rate; the listed per-item rules supersede it.

Testing: node --test test/mob-gear.test.mjs; node scripts/check-mob-gear.mjs (isolated Chromium).