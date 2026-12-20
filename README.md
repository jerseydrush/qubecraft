[![Version](https://img.shields.io/badge/version-1.6.2-green.svg)](https://github.com/jerseydrush/qubecraft)
[![License](https://img.shields.io/badge/license-MIT-white.svg)](LICENSE)

# Qubecraft

[Play Qubecraft on Cloudflare Pages](https://qubecraft.pages.dev/)

Qubecraft is an independent fan project for web browsers and Telegram Mini Apps. It is not owned by, affiliated with, or endorsed by Mojang or Microsoft. Minecraft and associated marks belong to their respective owners.

[English](#english) · [Українська](#українська) · [Русский](#русский) · [Español](#español) · [Changelog 1.6.2](#changelog-162) · [Multiplayer setup](MULTIPLAYER.md)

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
- **Worlds and saves:** Normal, flat or single-biome worlds from a seed; new worlds are 128×128, with 192 vertical layers in the Overworld. Saves are local, with JSON export and import. Generation improvements do not replace existing terrain.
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
- **Миры:** обычный, плоский или с одним биомом. Новые миры имеют размер 128×128; в обычном мире высота от Y = −64 до Y = 127. Можно задать сид и переносить сохранения через JSON. Рельеф старых миров не пересоздаётся.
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

## Changelog 1.6.2

- New standard Overworlds have 192 block layers, from Y -64 through 127, with sea level at Y 63. Mountains can rise higher, caves are less dense, and the bedrock floor has an uneven upper edge. Deepslate begins around Y 0, with diamond ore more common in the deepest layers.
- The newest terrain generator sets the physical ocean surface to Y 63 (top water block at Y 62). It makes fewer, larger connected cave systems, with winding tunnels and shared chambers instead of a repeating grid.
- Existing saves keep their original height and terrain generation, including the Y 128 layer in generator 22–24 saves. No automatic conversion is performed.
- A few separate upper caves, including low wide chambers, are added around and above Y 10 without replacing the deeper cave networks.
- New villages use a central farm torch and end lanterns to keep the irrigation channel from freezing. Untouched snowy farms in older worlds can receive the same lighting without overwriting player edits.
- Mining displays progressive cracks on the block's own shape rather than in the crosshair, including torchlit faces and fast Survival breaks. The held hand or tool keeps swinging while mining.
- Adjusted mobile chunk streaming to catch up while moving without increasing the frame budget on every device. New tall worlds stream vertical render sections around the player as needed. Empty sections and redundant queue scans are skipped. Phones and tablets default to Fast chunk loading; turn it off to restore the smaller frame budgets. Desktop frame budgets are unchanged.
- The pause button matches the height of the other HUD buttons. The top toolbar centers both pixel-art icons and the original symbols on desktop and mobile; the shared button setting restores the original labels and symbols. The desktop off-hand slot stays visible while empty. On mobile, full joystick deflection does not sprint unless the sprint button is on.
- Added a craftable clock that follows daylight in the Overworld and spins elsewhere. The compass points toward the Overworld spawn. Both work in item frames, and both are larger when held, as is the shield. The raised shield protects a 150-degree arc in front, not direct hits from the side or rear.
- Ladder targeting includes the gaps between rungs without changing movement or climbing. Leaves receive smooth, continuous lighting across chunk and section seams.
- With `/tick freeze`, players can still move and look around while the world and airborne projectiles stop. `/tick unfreeze` resumes the simulation.
- Taiga forests grow tall ferns. Harvesting plants in Survival shows a burst of matching particles.
- Terrain generation removes unsupported wild pumpkins and melons, orphaned natural beehives, and cactus sections after structures are placed, without removing saved player edits.
- Two dirt and two gravel craft four coarse dirt. A shovel creates a 15/16-height dirt path, which drops dirt unless mined with Silk Touch.
- New plains and jungle villages use dirt paths, taiga and snowy villages use gravel, and desert villages use smooth sandstone. Jungle houses use jungle wood.
- Trying to sleep in the Nether or End explodes the bed. In the Sift, a bed can be used to set a local respawn point.
- Cauldrons under open skies slowly collect rainwater. Roofs block rain, and it does not mix with lava or other contents.
- Hold Use to eat with audible bites. Melon slices and dried kelp are quicker to eat. Creative players can eat without using up the item.
- F3+B also shows projectiles, falling blocks and dropped items, including during a tick freeze. Source-water bubble columns pull loose items and player projectiles downward above magma or lift them and hold them at the open surface above soul sand. Held throws can queue while frozen; the projectiles stay still until unfreeze.
- PvP defaults to on for new worlds, and choosing Creative initially checks Cheats. Snow bricks mine faster with a shovel and ice faster with a pickaxe.
- Skeletons wait longer between bow shots; arrow speed and damage are unchanged.
- The game release is 1.6.2; WebSocket protocol remains 1.5. Update the browser client before joining a 1.6.2 hosted room.
