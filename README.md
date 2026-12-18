[![Version](https://img.shields.io/badge/version-1.4.2-green.svg)](https://github.com/jerseydrush/qubecraft)
[![License](https://img.shields.io/badge/license-MIT-white.svg)](LICENSE)

# Qubecraft

Qubecraft is an independent fan project for web browsers and Telegram Mini Apps. It is not owned by, affiliated with, or endorsed by Mojang or Microsoft. Minecraft and associated marks belong to their respective owners.

[English](#english) · [Українська](#українська) · [Русский](#русский) · [Español](#español) · [Changelog 1.4.2](#142)

## English

### Dimensions

- **Overworld** — Explore caves and swamps, or mine emeralds in the mountains.
- **Nether** — Light an obsidian portal to reach fortresses and bastions.
- **End** — Find the stronghold with `/locate end`, fill the portal frame with Eyes of Ender and face the dragon. Newly explored End worlds feature seed-dependent landscapes and purple woodland.
- **Sift** — Play the three note blocks from left to right in the Deep Dark vault to reach islands with healing water.

### Features

- **Survival, Creative, Spectator and Hardcore:** Craft, smelt, farm, fish and explore. Use the searchable Creative catalog, or explore in Spectator. Hardcore has no respawn.
- **Building and gear:** Connected glass, colored beds and carpets, torches and lanterns, configurable spawners, double chests and shared Ender chests. Tools and armor wear with use; materials include copper, netherite and pearlescent ore.
- **Controls:** Customizable desktop keys, FOV, and mobile controls. `U` toggles mouse capture or the fallback mouse look, `F2` takes a HUD-free screenshot, and `F3` shows debug information. `F5` cycles first person, third person from behind and third person from the front. Desktop and mobile both have camera and screenshot buttons. On mobile, tap Sprint above the joystick to toggle running. Use `F3+B` for hitboxes, `F3+G` for chunks and `F3+F4` for mode selection.
- **Brewing and enchantments:** Brew with water bottles, Nether wart and blaze powder; add gunpowder to a finished potion to make it throwable. Use lapis and XP at an enchanting table or apply books at an anvil.
- **Settings:** Custom PNG skins, original menu music and records, ambient audio and optional sound captions. **Settings → Resource pack → Download example** gives you a Qubecraft pack template with texture and item IDs.
- **Worlds and saves:** Normal, flat or single-biome worlds from a seed; new worlds are 128×128, with 96 vertical layers in the Overworld. Saves are local, with JSON export and import. Generation improvements do not replace existing terrain.
- **Chat:** `/tp x y z`, `/seed`, `/give`, `/gamemode`, `/time`, `/weather`, `/locate` and `/gamerule`. Press ↑ to recall a previous command. The world keeps running while chat is open.

To play locally, open `index.html` in a browser. The page loads Three.js from a CDN, so the first load needs internet.

## Українська

### Виміри

- **Звичайний світ** — Досліджуй печери й болота, шукай смарагди в горах.
- **Незер** — Запали обсидіановий портал, щоб дістатися фортець і бастіонів.
- **Енд** — Знайди фортецю командою `/locate end`, встав очі Енду в раму порталу й переможи дракона.
- **Сіфт** — У сховищі Глибокої темряви зіграй на трьох нотних блоках зліва направо, щоб потрапити на острови з цілющою водою.

### Особливості
Виживання, креатив, спостерігач і хардкор; крафт, риболовля, подвійні скрині та спільні ендер-скрині, настроювані спавнери, власні PNG-скіни й ресурс-паки. Клавіші, FOV та сенсорні кнопки налаштовуються. Світи можна зберігати й переносити у JSON. Для ресурс-пака завантаж приклад у налаштуваннях.

## Русский

### Измерения

- **Обычный мир** — Исследуй пещеры и болота, ищи изумруды в горах.
- **Незер** — Зажги обсидиановый портал, чтобы попасть в мир крепостей и бастионов.
- **Край** — Найди крепость командой `/locate end`, вставь очи Эндера в раму портала и сразись с драконом.
- **Сифт** — В святилище Глубинной тьмы сыграй на трёх нотных блоках слева направо, чтобы попасть на острова с целебной водой.

### Возможности

- **Режимы:** выживание с крафтом, плавкой и рыбалкой; творческий каталог с поиском; наблюдатель; хардкор без возрождения.
- **Постройки и снаряжение:** соединяемое стекло, цветные кровати и ковры, спавнеры с яйцами мобов, двойные сундуки и общие эндер-сундуки. Инструменты и броня обладают прочностью; среди материалов есть медь, незерит и перламутр.
- **Зелья и зачарования:** вари зелья на огненном порошке и зачаровывай снаряжение на наковальне. Книги встречаются в данжах, а редкую «Починку» можно выменять у Певца в Сифте, бросив ему перламутр.
- **Звук и внешний вид:** нотные блоки и пластинки, отдельные звуки измерений, субтитры, свои PNG-скины и ресурс-паки.
- **Управление:** настройки клавиш, FOV и сенсорных кнопок. `U` переключает захват мыши или обзор без захвата, `F2` сохраняет снимок без интерфейса, `F3` открывает отладку, а `F5` меняет вид: первое лицо, сзади и спереди. Кнопки снимка и смены вида есть на ПК и телефоне. Кнопка «Бег» расположена над джойстиком. `F3+B` включает хитбоксы, `F3+G` — границы чанков, `F3+F4` — выбор режима.
- **Миры:** обычный, плоский или с одним биомом. Новые миры имеют размер 128×128; в обычном мире высота от Y = −32 до Y = 63. Можно задать сид и переносить сохранения через JSON. Рельеф старых миров не пересоздаётся.
- **Чат:** `/tp x y z` телепортирует в текущем измерении; `~` задаёт координату относительно текущей позиции. Также доступны `/seed`, `/give`, `/gamemode`, `/time`, `/weather`, `/locate` и `/gamerule`. Стрелка ↑ возвращает предыдущую команду. Открытый чат не ставит мир на паузу.

**Ресурс-паки:** открой **Настройки → Ресурс-пак → Скачать пример**. В примере есть номера текстур и предметов. Пак Qubecraft — файл `.qcpack` или JSON с квадратными PNG-текстурами и значками. Minecraft ZIP-паки не поддерживаются. Ресурс-пак хранится в браузере; кнопка **Вернуть оригинал** его отключает. В разделе **Скин игрока** можно скачать пример скина PNG 64×64.

Для локальной игры открой `index.html` в браузере. При первой загрузке нужен интернет, чтобы получить Three.js.

## Español

### Dimensiones

- **Mundo normal** — Explora cuevas y pantanos o busca esmeraldas en las montañas.
- **Nether** — Enciende un portal de obsidiana para explorar fortalezas y bastiones.
- **End** — Localiza la fortaleza con `/locate end`, coloca ojos de Ender en el marco del portal y enfréntate al dragón.
- **Sift** — Toca los tres bloques musicales de izquierda a derecha en el santuario de la oscuridad profunda para llegar a las islas de aguas curativas.

### Características
Supervivencia, Creativo, Espectador y modo extremo; fabricación, pesca, cofres dobles, cofres de Ender compartidos y generadores configurables. Puedes personalizar las teclas, el FOV y los controles táctiles. Hay subtítulos de sonido, aspectos PNG, paquetes de recursos y exportación de mundos en JSON. Descarga el ejemplo en **Ajustes → Paquete de recursos**.

## Changelog

### 1.4.2

- **Desktop mouse capture:** Leaving the tab or window releases capture and clears held controls. If capture is no longer active after returning, the next click captures it cleanly without also breaking a block.
- **Creative sprint:** Double-tap forward on the keyboard or push the touch joystick forward twice to sprint, including while flying in Creative. The sprint shortcut and button still work. Sprint gently widens the view by default; turn it off next to the FOV setting.
- **Sift seeds and planting:** New Sift worlds vary more in outer island shape, elevation and pearl water pools. Previously visited Sift terrain keeps its layout. Sift land plants and the turquoise sapling can grow on ordinary grass.
- **Mob names:** The aiming badge shows the ID and, for named mobs only, the name tag. Ordinary mob names are displayed in the relevant teleport suggestions.
- **Pearlescent water in the Overworld:** Pearl water retains its colorful Sift shimmer and softly picks up local biome tones, including in the underwater haze. It also heals players in the Overworld, just as in Sift.
- **Time command:** `/time set` accepts `morning`, `day`, `noon`, `evening`, `night`, `midnight`, or any whole tick from 0 to 23999. The F3 view shows the current tick.
- **Exact mob teleport:** Aim at a nearby mob for its session ID, then use `/tp m1 @s` or `/tp m1 player`. Opening chat offers both commands for the target.
- **Transparent items:** Glass blocks and panes, regular ice and other translucent blocks retain their in-world transparency when held or dropped.
- **Mob teleport and command suggestions:** `/tp mob name "Pet Name"` or `/tp mob nearest sheep` moves an existing mob to a safe spot nearby in the same dimension. Press Tab or tap a suggestion to fill in part of a command.
- **Enchant command:** `/enchant sharpness 5` enchants the held item when compatible; `/enchant list` shows available enchantments. Names work in all four game languages.
- **Creative inventory and pearlescent blocks:** Weapons, tools and armor now have separate sections, ordered by item and material. Pack nine pearlescent pearls into a block or unpack it back into nine.
- **Fences and gates:** All nine plank families have craftable fences and gates. You can jump over a fence or closed gate with a carpet on it, but walking mobs cannot.
- **Sift:** Subtle pearlescent underwater haze, colorful fish and live coral reefs. Bone meal grows scattered underwater corals without replacing pearl water. Five native plants use distinct silhouettes and textures.
- **Graphics:** Smooth lighting is on by default and can be disabled in Graphics. Falling blocks pick up local light. Shears have a new sprite and three dimensional wood families have a new plank-side texture.
- **Mountains and oaks:** Large oaks with branches grow naturally and from saplings. More mountain ores are underground. Wider and deeper powder snow drifts hide the world from view when submerged.
- **Drops and harvesting:** Drops float and splash in both kinds of water; mobs also splash on entry. Snow needs a shovel for snowballs. Silk Touch recovers intact snow and supports axes, hoes, pickaxes and shovels. Manual spawn eggs have a separate limit.

- Inventory, crafting, and chests have a fixed close button and scrollable content. Search stays accessible, and inventory shortcuts remain visible on short screens.
- Moving a mobile control slider or resetting the controls previews the actual placement for a few seconds.
- On phones, the hotbar shows nine slots in landscape and five in portrait. Rotating back restores access to the hidden slots without removing their items.
- Bees fly around obstacles to visit flowers and bring nectar back to their nest. Use an empty glass bottle on a full nest to collect honey. Four honey bottles craft a honey block and return the empty bottles.
- Inventory holds 36 stacks, including the hotbar. Overflow stays on the ground in Survival, but excess picked-up items disappear in Creative. Dropped items expire after 10 minutes of play and keep their age across saves.
- The fatal damage source appears on the death screen and in chat. It is preserved when reloading a world from its death screen.
- Fishing rods support Lure I–III to shorten bite times, as well as Unbreaking and Mending. Fortune I–III boosts ore drops on pickaxes, flint odds on shovels, melon slices and glowstone dust on axes, and mature crops on hoes. Find Lure and Fortune books in fishing loot and treasure-room chests.
- Soul sand slows movement. Soul Speed I–II boots make it faster instead. Frost Walker boots freeze nearby still surface water when walking at shore level; the ice cracks and melts in bright conditions, and persists through the night until daylight. Respiration I–III helmets slow underwater air loss.
- Oceans in newly created worlds can contain ruins with magma and chests buried in sand or gravel. Look for coal, bones or rotten flesh, plus occasional enchanted books, fishing rods, seagrass or a golden apple. Sea pickles grow near ruins in groups of one to four; harvest them by hand. Warm oceans have turquoise water and sandstone ruins; ordinary ocean ruins retain their normal, mossy and cracked stone brick. Warm oceans grow living coral in four colors, with fans and branch shapes that preserve water and can attach to the sides or underside. Coral blocks have textured ridges and pores; the plant corals have eight simpler silhouettes with separate fan and branch textures. Coral grays out when dry and is harvested with Silk Touch. Underwater visibility is limited by colored haze. Warmer waters have a lighter green tint and more transparency, with a gentler effect in jungles and deserts.
- Turtles spawn in oceans and breed when fed seagrass. Their nests can hold four eggs per block, hatch into baby turtles and can be trampled by zombies. Breed turtles or search ocean ruins for scutes. Five scutes craft a turtle shell helmet, which extends breathing time underwater and can use Respiration.
- Different kinds of mobs can spawn as juveniles via natural spawns or summon eggs. Young mobs, including turtles hatched from nests and young zombies, mature after ten real minutes. Scripted boss encounters remain adult.
- Moving too far from a cast pulls the bobber back and ends fishing. The bobber also lands on dry ground and can hook nearby mobs on impact; reel to pull a hooked mob toward you. Fish bite only in water, and a catch gives an item, not a live fish.
- Adult sulfur cubes are larger and can spring out of water more easily. Deep lava lakes are slightly rarer in new worlds. They are rarer still near ice caves, where chalk-white calcite now forms veins through exposed deepslate. Dark caves spawn hostile mobs a little more often.
- Block placement and breaking have separate sounds across eleven material families, including wood, stone, dirt, sand, gravel, glass, ice, plants, cloth, snow and metal.
- Anvils restore the durability of tools and armor with their repair materials, or combine two identical pieces into one. Material repair costs more for armor and preserves enchantments and dyes.
- New worlds have occasional small pockets of plain dirt inside underground stone and deepslate.
- Rare tall oaks grow in newly generated worlds and from regular oak saplings. They have high trunks, horizontal limbs and broad crowns. Oak blocks use wood-specific names such as Oak Planks and Oak Fence.
- Falling blocks now reflect nearby light and darken at night or underground.
- Newly generated mountains have fewer exposed ore deposits and more veins underground. Emeralds are most common in mountain rock but also generate rarely at depth elsewhere. Coal becomes less common with depth and still generates in deepslate. Powder-snow patches are broader, with shallow edges and centers up to three blocks deep. Powder snow fully obscures the view from inside, without showing blocks behind it.
- Snow blocks and layers drop snowballs only when dug with a shovel; better shovels yield more. Silk Touch is available on pickaxes, shovels, axes and hoes, and a Silk Touch tool harvests the snow itself.
- Spawn eggs no longer compete with the ordinary wildlife cap. Aquatic eggs can target water directly, and an unsuccessful spawn does not consume the egg.
- Golden apples grant 4 absorption HP and brief regeneration. Enchanted golden apples grant 16 absorption HP, longer regeneration, and two minutes of fire resistance and damage resistance. Brew regeneration with a ghast tear, absorption with a golden apple, resistance with an iron ingot, and fire resistance with magma cream. All use Awkward Potions; add gunpowder for splash versions.
- Potion effects work and show their timers in Creative. Add glowstone dust to selected potions for a stronger level II; gunpowder still creates splash versions. Status effects emit small colored bubbles. Use /effect <effect> <level> <seconds> [hideParticles], /effect list or /effect clear [effect].

### 1.4.1

- **The End:** Newly visited End worlds have seed-dependent islands, hills and violet groves. Their new soil supports End trees, saplings, grass and decorative mushrooms. Bone meal works on the soil and saplings. Previously visited End worlds retain their terrain and builds.
- **Chorus and purpur:** Chorus grows taller and branches. Flowers yield multiple fruits; plant chorus on End stone and use bone meal to grow it faster. Smelt the fruit into non-edible popped chorus fruit to craft purpur building blocks and placeable, glowing End rods.
- **Wood:** End wood has purple planks, matching building pieces, doors, trapdoors, signs and a boat. Right-click logs with an axe to strip them, including Nether logs. Three logs also craft three all-bark blocks without exposed end grain.
- **Stonecutting:** Craft a stonecutter from three stone blocks and one iron ingot. One building block makes one stair or wall, or two slabs. Smelt cobblestone into stone and stone into smooth stone. Silk Touch collects stone intact; smooth stone has slabs, stairs and walls.
- **Sponges:** Dry sponges absorb ordinary and pearlescent water, then turn wet and stop absorbing. Dry them in a furnace or by placing them in the Nether. A hoe is the fastest tool for both. Dry sponges are no longer craftable from hay and wool.
- **Cheese:** Turn a milk bucket into cheese and keep the empty bucket. Cheese is edible; nine pieces compact into a cheese block with matching slabs, stairs and connecting walls.
- **New mobs:** The Overworld stronghold has a silverfish spawner near the End portal. A successful Ender Pearl teleport has a small chance to spawn an Endermite at the destination. Silverfish usually drop one iron ingot, sometimes none, and rarely two; Endermites have a 25% chance to drop one chorus fruit.

- **Creative polish:** Item frames display a copy without consuming the held item. Powder snow shows a frost overlay without applying a freeze effect, slowdown or damage.

### 1.4

- **Enchanting:** Craft an enchanting table from obsidian, diamonds and a book. Lapis and XP pay for an enchantment compatible with the selected item. Up to 15 bookshelves with a clear gap improve the offers. Mine lapis ore for 3–5 lapis, or craft a reversible storage block.
- **Books and displays:** Make paper from sugar cane, a book from paper and cow leather, and a book and quill from a book and chicken feather. Write several pages and sign a finished book to lock the text. Frames use eight sticks and leather, attach to any face of a block, and hold removable items.
- **Farming:** Grow beetroot, carrot, potato and cabbage. Carrots, potatoes and cabbages plant directly; beetroot has seeds. Wild crops provide the first harvest. Bake potatoes and craft golden carrots with eight gold nuggets. Shear melons and pumpkins for seeds; mature stems grow fruit in an adjacent block. Melons appear in jungles; pumpkins in plains and snowy biomes. Carve and wear a pumpkin to avoid provoking Endermen by eye contact, or pair it with a torch to make a Jack o’Lantern.
- **Materials and building:** Added melon and pumpkin slabs, stairs and walls. Compress carrots, potatoes, beetroot, cabbage and wheat into blocks and unpack them again. Trade nine nuggets for one iron or gold ingot in either direction. Nine ice blocks make packed ice; mine it back with a Silk Touch pickaxe. Updated the gold block texture and matched dirt to the local turf’s soil.
- **Mobs and brewing:** Breed pigs with carrots, chickens with seeds, and cows and sheep with wheat. Mountain goats breed with cabbage and charge after being hit. Desert zombies and skeletons spawn in deserts. One in four snow zombies carries throwable ice shards. Brew a freezing potion from an ice shard, or use gunpowder to turn finished potions into splash potions.
- **Plants and weather:** Short and double-height grass, taiga ferns, desert shrubs, renewable sugar cane and cactus flowers. Plant cactus flowers in soil as decoration, or smelt cactus for green dye. Dyes are obtainable from flowers and mixing. Lily pads turn to face different directions when placed. Thunder has a new sound, and lightning draws down from the sky with a soft flash.
- **Desktop controls:** When the host does not allow pointer lock, click the game to use mouse look without native capture. Move the pointer near the edge of the game window to keep turning, and press `U` to release. Native pointer capture still works where available.
- **Cauldrons and armor:** Craft a cauldron from seven iron ingots. Fill it with water, lava, pearlescent water or liquid from bottles, and collect portions with empty bottles. Dye regular water to color leather armor; plain water washes the color off. All equipped armor is visible from both third-person views.
- **Composting:** Seven wooden slabs make a composter. Mix wood types freely. Plant matter and bone meal fill it, and a full composter yields one bone meal. Bone meal has a new icon.
- **Underwater plants:** Bone meal grows seagrass on the bottom and can speed up kelp. Kelp also grows slowly on its own. Smelt kelp for a light snack; nine dried kelp make a reversible storage block.
- **Redstone and netherite:** Right-click redstone ore for a short glow. Redstone circuits are not implemented. Nine netherite ingots make a blast-resistant block, which can be unpacked into the same nine ingots.
- **Concrete:** All 15 wool colors are available. Craft powder from clay and the matching dye. It falls like sand and hardens on contact with water. Use a shovel on powder and a pickaxe on concrete.
- **Bamboo and bows:** Bamboo grows over time and the whole stalk drops when its base is broken. Its texture is distinct from sugar cane. Turn it into blocks, planks, stairs, slabs, fences and gates. Hold use to draw a bow, then release to shoot a pale-blue arrow. Drawing longer increases speed and damage.
- **Bubble columns and item icons:** Underwater magma pulls down, while soul sand lifts you; the bubbles replenish air. Magma still hurts on contact unless you sneak. Crystals and other shaped items have silhouettes that match their 3D models in the inventory. Empty, water, lava and pearlescent-water buckets have distinct icons.
- **Water flow:** New water spreads in slower steps without changing its maximum range.
- **End crystals:** Place crystals on obsidian or bedrock. Crystals on the End's obsidian pillars heal the dragon; break them with melee attacks or projectiles. Four crystals around the exit portal still bring the dragon back.
- **Eggs, milk and cake:** Adult chickens lay throwable eggs. Milk cows with an empty bucket. Craft a cake from sugar, milk and an egg, and place it to eat a slice at a time. The milk buckets come back empty after crafting.
- **Magma and powder snow:** Magma animates softly and gives off a little light. Mountain powder snow causes players and mobs to sink slowly and freeze. Leather boots let players stand on it. Nether portal blocks cannot be mined in Survival; break their obsidian frame to collapse the field.
- **Nether travel and combat:** Portals pick a safe landing near the destination frame. Use `/tp nether`, `/tp nether x y z`, or the equivalent for Overworld, End and Sift. Mobs briefly tint red while keeping their textures when damaged. New bastions have roofs, interior piglins and hidden chests along a small maze.
- **Recipe search:** Search crafting and smelting by item or ingredient in any of the four game languages, regardless of the interface language.
- **Deepslate and negative heights:** The Overworld extends down to Y = −32. Mine deepslate and its ore variants, find most newly generated diamonds in the deep layer, and explore deep caves and lava lakes. Existing worlds gain the extra layers without moving or resetting their buildings; the other dimensions keep their original height limits.
- **Item frames and composter:** Frames have warm oak, brass corners and woven lining. Pick the displayed item with middle-click, or the frame if it is empty. The held composter has a textured wooden bottom.
- **Mouse controls:** Normal browsers prefer native pointer lock; the Mini App fallback is available when the host does not allow locking.
- **Fungi and bone meal:** Crimson and warped fungi grow their corresponding Nether trees. Two smaller Nether mushrooms are separate varieties. Bone meal grows native vegetation on compatible Nether and Sift soils.
- **Boats and ocean life:** Unsupported boats fall, every boat type breaks in lava, and peaceful squids swim in oceans and suffocate on land. Blazes glow softly even in darkness.
- **Saves:** Existing surface terrain and builds are retained. The deep layer also generates beneath older Overworlds; some surface generation changes from 1.4 still require a new world. The game keeps the original browser autosave before first saving an upgraded copy.
- **Lush caves:** Harvest glow berries from shining cave vines and feed them to Blabs. Glow squid live in lush-cave ponds. Use their ink to make either side of a sign glow in its dye color, or white without dye. Ordinary squid ink crafts into black dye.
- **Azaleas and soil:** Use bone meal on azaleas to grow a tree where there is room. In new worlds, solitary azalea trees above lush caves have rooted soil beneath them, and coarse dirt occurs in the taiga.
- **Bone meal and magma:** Fertilizing suitable land or seabed grows scattered plants within three blocks. Seagrass and kelp no longer grow directly on magma. Its underwater bubbles pull you down strongly, but you can swim out sideways.
- **Boat riders:** The player sits on the bench in both third-person views. First-person view also lowers to seated eye height.
- **Food-block shapes:** Craft stairs, slabs and connecting walls from cabbage, carrot, potato, beetroot, hay, dried kelp and honey blocks, as well as melons and pumpkins.
- **Raw metals:** Ordinary and deepslate iron, copper and gold ore yield raw metals. Use Silk Touch to recover the ore blocks themselves; both forms can be smelted into ingots. Pack nine pieces of raw metal into a separate, reversible storage block. Nether gold ore still yields gold nuggets.
- **Sunflowers:** Tall sunflowers always face sunrise, even when placed by the player. Craft two yellow dye from one sunflower.
- **Deepslate building:** Polish cobbled deepslate, then craft slabs, stairs and connecting walls from cobbled or polished deepslate.
- **Melon textures:** The block and its stairs, slabs and walls share a fresh pink cut face with seeds and a striped rind. The slice icon now matches.
- **Glistering melon:** Craft a non-edible glistering melon slice from one melon slice and eight gold nuggets.
- **Small fixes:** Gear shows a durability bar only after taking wear. Wild pumpkins in snowy biomes generate with a snow cap. Leaving Spectator underground keeps the player in place when clear, or looks for safe space nearby instead of automatically moving to the surface.
- **Dripstone and lava:** Dripstone and polished dripstone have slabs, stairs and connecting walls. Pointed dripstone forms on dripstone bases. A hanging stalactite below a full block with a lava source above it slowly fills a cauldron through a clear gap. Spreading lava cannot form new sources.
- **Plants:** Sunflowers have modeled stems, leaves and flower heads and still face sunrise. Bamboo grows on podzol; sugar cane can grow on podzol next to water.
- **Sandstone:** Four sand blocks craft sandstone, which can be smelted into smooth sandstone. Both have stairs, slabs and connecting walls, and these blocks do not fall.
- **Creative tools:** Light blocks (levels 0–15) work in air or water without replacing the liquid or blocking movement. A barrier blocks movement without visible geometry. Hold a light block to reveal light markers, or a barrier to reveal barriers. In Creative, right-click to place and left-click while holding the matching tool to remove. Light and barriers persist per dimension.
- **Inventory command:** `/clear` empties carried inventory and the hotbar. `/clear potato 32` removes up to 32 potatoes; `/clear potato all` removes all carried potatoes. Equipped armor and storage chests are left alone. Item names work across all four languages.
- **Visuals and controls:** Cabbage and potato blocks have distinct textures shared by their building variants. Ice crystals glow from both the floor and ceiling. Pointer recapture no longer also uses or mines a block; releasing the cursor clears held actions.
- **Explosions and fire:** End crystals deal nearby damage, break a small number of blocks and leave a few fires. Lightning creates a charged creeper with a stronger explosion and its own Creative spawn egg. Use `/gamerule mobGriefing false` for mob block damage, `/gamerule tntGriefing false` for TNT block damage, and `/gamerule doFireTick false` to stop fire spreading or consuming blocks. Nether woods do not burn.
- **Creative inventory:** Ordinary glass is now listed with colored glass and panes.
- **Item frames:** Regular frames have a leather lining and darken with the world. Make a glow item frame with an ordinary frame and one glow ink sac. The brighter frame and its displayed item stay visible in darkness, without casting light on surrounding blocks.
- **Sound:** Ordinary and soul fire crackle differently nearby, even with `doFireTick` off. Previously quiet mobs now have distinct ambient calls, including both squid types and axolotls. Sounds fade with distance and have localized captions.
- **Lava light:** Lava sources, flowing lava and cauldrons containing lava illuminate nearby blocks. More lava in a cauldron gives it a stronger glow.
- **Pick block:** Middle-click selects a matching item already in the hotbar. Otherwise it uses the closest free slot, preferring the right on a tie. A replacement happens only if the hotbar is full, and the previous item stays in the inventory.
- **Cave formations:** Icicles, sulfur crystals and dripstone can generate in multi-block chains. Opposing tips sometimes meet, and established formations extend slowly under suitable conditions. Players can extend supported chains manually to the world's height limit.
- **Mobile display and touch:** The game surface resizes with the visible layout when rotating a phone, including inside the Telegram Mini App. The joystick and camera track separate fingers and release held actions safely during rotation.
- **Hide the HUD:** Press F1 or tap the F1 button to hide the interface. The F1 button stays on screen on desktop and mobile so the interface can be restored. Saved screenshots never include the button.
- **Growth tuning:** Cave formations mostly get their length when the world generates. Natural extension is now very rare during play; manual extension is unchanged. A string placed directly above bamboo or sugar cane caps its growth until removed.
- **Creeper fuse and blast loot:** Regular and charged creepers hiss and flash white for about two seconds before exploding. Retreating or breaking line of sight cancels their fuse. Killing either type yields gunpowder. Explosions remove dropped items already nearby, then generate loot from the blocks broken in that blast.
- **Large mushrooms and trees:** Bone meal grows large red and brown mushrooms when there is room. Trees and mushrooms leave player blocks intact, growing around obstacles in the canopy when possible.
- **Leaves:** Azalea leaves have a new texture, with violet blossoms on the flowering variant. Shears and Silk Touch recover the leaf blocks. Hoes break leaves faster and improve the odds of sticks, saplings and applicable fruit drops.
- **Faster harvests:** Axes are fastest on melon, pumpkin and vegetable storage blocks, including their construction variants. Hoes are the quickest tool for hay bales and their shapes.
- **World loading:** Creating, opening or importing a world and visiting another dimension now show localized loading progress. Terrain preparation runs in smaller batches; nearby chunks are drawn first, with farther chunks filled in as needed.
- **iPhone touch controls:** Camera drags survive small Telegram viewport changes, without carrying a stale gesture across rotation. Android and joystick behavior are unchanged.
- **Natural growth:** Plants wait 20 seconds of active play after entering a world or dimension. Sugar cane, bamboo, cactus and kelp then grow in smaller, slower batches near the player. Bone meal still works immediately.
