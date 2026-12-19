[![Version](https://img.shields.io/badge/version-1.6.1-green.svg)](https://github.com/jerseydrush/qubecraft)
[![License](https://img.shields.io/badge/license-MIT-white.svg)](LICENSE)

# Qubecraft

[Play Qubecraft on Cloudflare Pages](https://qubecraft.pages.dev/)

Qubecraft is an independent fan project for web browsers and Telegram Mini Apps. It is not owned by, affiliated with, or endorsed by Mojang or Microsoft. Minecraft and associated marks belong to their respective owners.

[English](#english) · [Українська](#українська) · [Русский](#русский) · [Español](#español) · [Changelog 1.6.1](#changelog-161) · [Multiplayer setup](MULTIPLAYER.md)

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

## Changelog 1.6.1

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
- On horseback, hold jump and release in the green zone for the highest jump. Riders face forward on their own screen and in multiplayer. Horses whinny, react to damage, and have hoofbeats. Sneak-right-click a horse to remove its armor without removing the saddle.
- Command blocks have distinct inventory and hotbar icons. Change an already placed block between impulse, chain and repeating modes in its editor without losing its command or activation settings.
- Hold use to keep throwing splash and lingering potions, experience bottles, snowballs, eggs and ice shards. Ender pearls have a one-second cooldown.
- The `/tick` command can freeze and unfreeze world simulation or change its speed. Default speed is 20 TPS; chat and camera controls remain available during a freeze.
- Armor stands display armor, mob heads and handheld items, including shields. They respond to lighting and show enchantment glint. There is no crafting recipe, but placed stands work in Survival.
- World boats have larger hulls and wider bench spacing for two passengers. Only the front player steers.
- Mounted horses can step up one block if the rider has headroom. Losing focus clears held steering and jump input.
- Rapid crouching during knockback no longer causes a player to slip through the floor; crouching remains supported at block and slab edges.
- Armor stands fall when their support is removed, can be placed on thin snow, and survive a slab pushed into their base. Aim at a hand to give it an item without using it.
- F3+B also shows hitboxes for armor stands, boats, minecarts, item frames and End crystals.
- The `@n` selector chooses the nearest matching entity. Use `/tp` to move stands, boats and minecarts; carts need a free rail and item frames cannot teleport. `/kill` also recognizes frames, stands, boats and carts.
- Leads pull horses over steps. During Creative flight, leashed mobs can rise, hover and descend gently without fall damage when landing.
- Torches and other partial blocks can replace thin snow layers. Matching slabs form a double slab, which still drops two slabs instead of the full material block. Block light of 11 or more melts regular ice and snow layers; daylight and redstone torches do not.
- In Creative, replacing equipment on an armor stand swaps it with the selected item while preserving durability and enchantments.
- Shields have a full 3D model in the player's and armor stand's hands. Axes bypass shielding. Unbreaking reduces shield wear, and Mending repairs eligible items in either hand.
- Melee hits while falling after a jump deal 1.5x damage and emit critical particles. Thorns I–III can retaliate against attacking mobs; enchanted books can be found as dungeon loot.
- Adult horses can board a boat's rear seat when nudged close, leaving the front free for a player. On land, horses reroute when blocked and correctly move and recover after knockback. Mounted horses turn smoothly without slowing down the player's camera.
- Players can land on and stand on a boat without taking a seat. Curved rail textures no longer flicker where track segments meet.
- Teleporting to a player tries that player's exact position first, using a nearby safe spot only when needed. Minecarts prefer a free rail at the destination.
- The startup message shows game release 1.6.1 separately from the unchanged WebSocket protocol 1.5.
