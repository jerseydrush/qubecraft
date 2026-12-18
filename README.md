[![Version](https://img.shields.io/badge/version-1.4-green.svg)](https://github.com/jerseydrush/qubecraft)
[![License](https://img.shields.io/badge/license-MIT-white.svg)](LICENSE)

# Qubecraft

Qubecraft is an independent fan project for web browsers and Telegram Mini Apps. It is not owned by, affiliated with, or endorsed by Mojang or Microsoft. Minecraft and associated marks belong to their respective owners.

[English](#english) · [Українська](#українська) · [Русский](#русский) · [Español](#español) · [Changelog 1.4](#14)

## English

### Dimensions

- **Overworld** — Explore caves and swamps, or mine emeralds in the mountains.
- **Nether** — Light an obsidian portal to reach fortresses and bastions.
- **End** — Find the stronghold with `/locate end`, fill the portal frame with Eyes of Ender and face the dragon.
- **Sift** — Play the three note blocks from left to right in the Deep Dark vault to reach islands with healing water.

### Features

- **Survival, Creative, Spectator and Hardcore:** Craft, smelt, farm, fish and explore. Use the searchable Creative catalog, or explore in Spectator. Hardcore has no respawn.
- **Building and gear:** Connected glass, colored beds and carpets, torches and lanterns, configurable spawners, double chests and shared Ender chests. Tools and armor wear with use; materials include copper, netherite and pearlescent ore.
- **Controls:** Customizable desktop keys, FOV, and mobile controls. `U` toggles mouse capture or the fallback mouse look, `F2` takes a HUD-free screenshot, and `F3` shows debug information. `F5` cycles first person, third person from behind and third person from the front. Desktop and mobile both have camera and screenshot buttons. On mobile, tap Sprint above the joystick to toggle running. Use `F3+B` for hitboxes, `F3+G` for chunks and `F3+F4` for mode selection.
- **Brewing and enchantments:** Brew with water bottles, Nether wart and blaze powder; add gunpowder to a finished potion to make it throwable. Use lapis and XP at an enchanting table or apply books at an anvil.
- **Settings:** Custom PNG skins, original menu music and records, ambient audio and optional sound captions. **Settings → Resource pack → Download example** gives you a Qubecraft pack template with texture and item IDs.
- **Worlds and saves:** Normal, flat or single-biome worlds from a seed; new worlds are 128×128×64. Saves are local, with JSON export and import. Generation improvements do not replace existing terrain.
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
- **Миры:** обычный, плоский или с одним биомом. Новые миры имеют размер 128×128×64. Можно задать сид и переносить сохранения через JSON. Рельеф старых миров не пересоздаётся.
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
- **Saves:** Old worlds keep their original terrain and builds. Create a new world to see the new natural deposits, plants and crops.
