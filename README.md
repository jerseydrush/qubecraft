[![Version](https://img.shields.io/badge/version-1.6.1-green.svg)](https://github.com/jerseydrush/qubecraft)
[![License](https://img.shields.io/badge/license-MIT-white.svg)](LICENSE)

# Qubecraft

[Play Qubecraft on Cloudflare Pages](https://qubecraft.pages.dev/)

Qubecraft is an independent fan project for web browsers and Telegram Mini Apps. It is not owned by, affiliated with, or endorsed by Mojang or Microsoft. Minecraft and associated marks belong to their respective owners.

[English](#english) · [Українська](#українська) · [Русский](#русский) · [Español](#español) · [Changelog 1.5](#15) · [Multiplayer setup](MULTIPLAYER.md)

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
- **Settings:** Custom PNG skins, original menu music and records, ambient audio and optional sound captions. **Settings → Resource pack → Download example** gives you a working Qubecraft pack example with textures, translations, sounds and music.
- **Worlds and saves:** Normal, flat or single-biome worlds from a seed; new worlds are 128×128, with 96 vertical layers in the Overworld. Saves are local, with JSON export and import. Generation improvements do not replace existing terrain.
- **Chat:** `/tp x y z`, `/seed`, `/give`, `/gamemode`, `/time`, `/weather`, `/locate` and `/gamerule`. Press ↑ to recall a previous command. The world keeps running while chat is open.

To play locally, run `npm ci` followed by `npm start` and open `http://localhost:3000/`. Serve the complete checkout, including `src/`. Three.js is loaded from a CDN.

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

**Ресурс-паки:** открой **Настройки → Ресурс-пак → Скачать пример**. В примере есть номера текстур и предметов. Пак Qubecraft — файл `.qcpack` или JSON с PNG-текстурами и значками, переводами, звуками и музыкой. Minecraft ZIP-паки не поддерживаются. Ресурс-пак хранится в браузере; кнопка **Вернуть оригинал** его отключает. В разделе **Скин игрока** можно скачать пример скина PNG 64×64.

Для локальной игры открой `index.html` в браузере. При первой загрузке нужен интернет, чтобы получить Three.js.

## Español

### Dimensiones

- **Mundo normal** — Explora cuevas y pantanos o busca esmeraldas en las montañas.
- **Nether** — Enciende un portal de obsidiana para explorar fortalezas y bastiones.
- **End** — Localiza la fortaleza con `/locate end`, coloca ojos de Ender en el marco del portal y enfréntate al dragón.
- **Sift** — Toca los tres bloques musicales de izquierda a derecha en el santuario de la oscuridad profunda para llegar a las islas de aguas curativas.

### Características
Supervivencia, Creativo, Espectador y modo extremo; fabricación, pesca, cofres dobles, cofres de Ender compartidos y generadores configurables. Puedes personalizar las teclas, el FOV y los controles táctiles. Hay subtítulos de sonido, aspectos PNG, paquetes de recursos y exportación de mundos en JSON. Descarga el ejemplo en **Ajustes → Paquete de recursos**.

## Resource pack format

A pack is one JSON file (`.qcpack` or `.json`, up to 8 MiB), with `format: "qubecraft-resources-1"` and a `name`. Include only the parts you want to replace:

- `tiles` and `items`: IDs mapped to square PNG data URLs (8–256 px).
- `lang`: partial overrides under `en`, `ru`, `uk`, or `es`. Use `ui` for common interface keys, `items` for item names by ID, and `text` for supported labels and messages keyed by the exact English phrase.
- `audio`: audio IDs mapped to embedded base64 data URLs. `menu` replaces menu music, `click` replaces a button click; record and other sound IDs are in the downloaded example.

Download the example from Settings → Resource pack. Old texture-only packs still work; Minecraft ZIP packs do not.

## Changelog

[Modernization and verification](MODERNIZATION.md) · [Standalone server](server/README.md)

### 1.5

[Release checklist](RELEASE_CHECKLIST_1_5.md) | [Worlds](WORLDS.md) | [Cloudflare relay](cloudflare/README.md)

- Multiple local worlds, opt-in LAN or relay rooms, in-game player names, chat and a player list with ping and skin portraits.
- Four built-in skins, exact slider values and main-menu FOV preview.
- New-world generator v13, four difficulty presets, gentler hostile spawning, and updated podzol/rooted dirt. Older worlds keep their generator and the panorama retains its seed.
- Off-hand swapping, shields and spawn compasses. Oriented beds, sleep voting, bookshelf drops and lecterns.
- Smokers and blast furnaces, more fuel options, better fishing and projectile pickup, targeted /kill, and correct drops from combined slabs.

See [multiplayer setup and current limits](MULTIPLAYER.md). The static website does not include a running Internet relay.

### 1.4.4

- The /weather command accepts an optional duration in world ticks. Sugar has a new white, granular item texture.
- Drowned undead walk upright on land and can come ashore. Skeletons draw their bows before firing, and armed drowned wind up with an audible trident throw. Aquatic spawn eggs also work on land. Diamond and diamond ore are searchable in Russian.
- Live coral fans and plants emit a dim light. Coral blocks and dead corals stay unlit. Drowned zombies and skeletons swim a little slower.
- Mob attacks have distinct sounds, including skeleton bow shots. Knockback I–III is available on swords and as enchanted books in loot chests or Creative. The /enchant command supports any held item with levels up to 255.
- Getting buried under falling blocks can cause suffocation; their texture blocks the camera instead of showing through the terrain.
- New pixel art for diamonds and rotten flesh.
- Stuck projectiles fall when their support breaks without resetting their lifetime. Skeleton arrows cannot be picked up and last a minute on the ground or three minutes on the player model. Undead transformations take 48 or 60 seconds per stage.
- Heart of the Sea and Nautilus Shell appear in Creative Materials and inventory search.
- Right-click rotates the item in a frame, while left-click removes it. The English name is now Drowned Zombie.
- Arrows and thrown tridents stick visibly in blocks and react to world lighting. Survival projectiles can be recovered unless they came from Infinity or mobs; Loyalty still returns the trident. Land mobs move more slowly in water, and drowned swim up and down with a horizontal pose. Bone meal spreads sea pickles over living coral underwater. The HUD shows the highest buildable Y at the ceiling.
- Original background tracks rotate in the menus and occasionally play in the world, with smoother pause transitions. Rain has softer transients and desert sandstorms have distinct gusts.
- Using an item while aiming at a normal or glow item frame interacts with the frame first.
- Monsters spawn more reliably in dark connected caves and on the surface at night.
- Land mobs try to go around water. Magma and soul sand bubble columns move land mobs without affecting aquatic creatures.
- Added drowned zombies and skeletons, bows for all skeleton variants, and reversible cold and water transformations for both undead families.
- Added tridents, nautilus shells, undead loot changes and trident enchantments: Loyalty, Riptide and Channeling. Tridents can also appear in ocean ruins.
- New worlds generate ocean ruins in groups of two or three structures. Each ruin chest has a 12% chance to contain a Heart of the Sea; the item has no use yet. Drowned spawn more often near ocean ruins, and armed drowned have a 25% chance to drop their trident.
- Doors have full-height first-person models.
- Rainfall and snowfall have distinct ambient sounds.
- Smooth lighting follows torchlight across terrain steps and softens the edges of block shadows.

### 1.4.3

- Glow berry vines without berries can be placed under ceilings. Doors have tall inventory icons, distinct from square trapdoor icons.
- Bamboo planks craft doors and trapdoors. Cave berry vines are now called glow berry vines.
- Portals place players in a safe spot near the linked exit, not at their previous location in the dimension. Explicit teleport coordinates are unchanged.
- Crimson vines grow down from Nether canopies, and Warped vines twist up from the ground. All vines and wall ladders are climbable. Nine woods have ladder recipes.
- Clear ice and all glass let light through. Smooth lighting softens block-shadow edges, and the player model responds to local light.
- F3+B shows the player hitbox and blue look-direction arrows for the player and mobs.
- A day now lasts five real minutes at the default tick speed, with smoother sunrise and sunset.
- Luminous blocks glow in first-person hands. Underwater ambience differs between regular and pearlescent water, and magma and soul sand bubble columns have distinct sounds.
- Nearby mobs call out at random, and exposed water and lava are audible nearby. Ripe cave vines have larger clusters of glowing berries.

- Unwaxed copper takes three to five in-game days per oxidation stage. Progress persists between play sessions.
- Powder snow blocks close-up clipping and shows its texture while the camera is inside instead of a black screen.
- The /effect help now shows optional arguments. Without a level and duration, timed effects default to level I for 30 seconds.
- Tamed Blabs can sit and stay: crouch and use to toggle, or use with an empty hand to pet. Sitting persists across saves. Wild Blabs avoid entering portals on their own and do not follow players between dimensions.
- All four torches can be wall-mounted. Torch textures are aligned on walls and floors, and torches share a Creative category except Copper Torch, which remains under Copper. Light-source icons glow, and nearby lamps emit small sparks.
- Redstone torches emit a faint light without melting ice or icicles. Creative light levels 0–11 do not thaw temporary Frost Walker ice.
- `/gamerule randomTickSpeed 0` pauses natural block changes such as melting, plant growth, leaf decay, copper oxidation, fire spread and coral drying. Fluid flow and player actions still work.
- Doors and trapdoors share one Creative category. Doors have distinct two-block artwork, and neither doors nor trapdoors cast shadows.
- The web game moved to [Cloudflare Pages](https://qubecraft.pages.dev/).
- Four clay blocks craft one brick block. Use a pickaxe on brick blocks, stairs, slabs and walls.
- Resource packs can now replace translations, menu music, records and supported sound effects. The downloadable example includes working examples of the new asset types.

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

# Qubecraft 1.6

- Villages have biome palettes, a fenced well, a bell that sends villagers home, and working farms with composters. Iron golems guard villages and can be built from iron blocks and a pumpkin.
- Redstone now includes wiring, signal components, target blocks, lamps, item ejection, pistons, controls, and redstone-only iron doors and trapdoors. Rails, minecarts, and hoppers use the same signal system.
- Lingering potions, tipped arrows, smithing templates, workstations, maps, banners, patterns, mob heads and additional music discs expand crafting and exploration.
- New worlds use generator 18. The Nether now varies its biomes, roof, floor, tunnels and lava with the seed. Existing worlds keep their original generator. In new worlds, the Sift gate uses reinforced deepslate.
- Existing worlds may be opened without conversion. The WebSocket envelope is still protocol 1.5; a 1.6 host requires an updated game client for new blocks, inventories, and craft actions.
- The Pages relay still uses the same /ws path and internal Worker service binding. The Wrangler configuration keeps direct workers.dev and version URLs disabled on redeploy.

The redstone system and decoration options are Qubecraft implementations, not a block-for-block Minecraft implementation. This release does not change the project license or ship copied game assets.

# Qubecraft 1.6.1

- Survey Maps display terrain in hand, including improved relief shading and water colors.
- A blocked or missing return portal no longer sends the player back into the other dimension. The game looks for a safe place in the Overworld instead.
- Smoother shadows on water, including Sift’s pearlescent water. Clouds can be disabled in graphics settings.
- Players can move minecarts and ordinary mobs by walking into them. Rails take time to break by hand and are quicker to mine with a pickaxe.
- Updated redstone dust art and added a blue-eyed black rabbit variant.
- Horses spawn in plains, can be tamed and bred with apples, wear all nine full armor materials, and can travel through portals with their riders. Tamed horses do not despawn. Saddled pigs can be steered with a carrot on a stick.
- Craft leads from four string and a slimeball or find them in treasure chests. A lead can tow a boat, guide a passive mob, or tie either to a fence; the rope responds to world lighting.
- Bottles o' Enchanting stack to 64, grant 3–11 experience per throw, and are not consumed in Creative. Find them in abandoned mineshafts and other loot chests. Saddles and horse armor are also available in treasure, dungeon, and selected Nether chests.
- Player-targeting commands such as `/give` accept player names and selectors such as `@a`, `@p`, and `@r`. Selector filters include name, distance, limit, sort, and game mode.
- Impulse, chain and repeating command blocks can be configured in Creative with cheats. They accept commands up to 4096 characters. Use `/gamerule commandBlockOutput false` to mute their chat output. Room administration and dimension changes still require a player.
- A command block minecart runs its command when entering a powered rail or when that rail turns on. Standard minecarts can pick up eligible mobs, and primed TNT minecarts visibly flash.
- In Survival, boats and minecarts take multiple hits by hand; stronger swords can break them in one strike.
- Filled buckets and potion bottles no longer stack. Empty buckets, glass bottles and experience bottles stack to 64.
- The title-screen panorama no longer inherits rain or audio from the last world; menu music still plays.
- Skins now use raised transparent outer layers on the head, jacket, sleeves and trousers. This applies to local custom PNG skins and the built-in skins visible to other players. Custom PNGs remain local.
- The startup message shows game release 1.6.1 separately from the unchanged WebSocket protocol 1.5.
