[![Version](https://img.shields.io/badge/version-1.3.3-green.svg)](https://github.com/jerseydrush/qubecraft)
[![License](https://img.shields.io/badge/license-MIT-white.svg)](LICENSE)

# Qubecraft

Qubecraft is an independent fan project for web browsers and Telegram Mini Apps. It is not owned by, affiliated with, or endorsed by Mojang or Microsoft. Minecraft and associated marks belong to their respective owners.

[English](#english) · [Українська](#українська) · [Русский](#русский) · [Español](#español) · [Changelog 1.3.3](#133)

## English

### Dimensions

- **Overworld** — Explore caves and swamps, or mine emeralds in the mountains.
- **Nether** — Light an obsidian portal to reach fortresses and bastions.
- **End** — Find the stronghold with `/locate end`, fill the portal frame with Eyes of Ender and face the dragon.
- **Sift** — Play the three note blocks from left to right in the Deep Dark vault to reach islands with healing water.

### Features

- **Survival, Creative, Spectator and Hardcore:** Craft, smelt, farm, fish and explore. Use the searchable Creative catalog, or explore in Spectator. Hardcore has no respawn.
- **Building and gear:** Connected glass, colored beds and carpets, torches and lanterns, configurable spawners, double chests and shared Ender chests. Tools and armor wear with use; materials include copper, netherite and pearlescent ore.
- **Controls:** Customizable desktop keys, FOV, and mobile controls. `U` toggles mouse capture, `F2` takes a HUD-free screenshot, and `F3` shows debug information. `F5` cycles first person, third person from behind and third person from the front. Desktop and mobile both have camera and screenshot buttons. On mobile, tap Sprint above the joystick to toggle running. Use `F3+B` for hitboxes, `F3+G` for chunks and `F3+F4` for mode selection.
- **Brewing and enchantments:** Brew with water bottles, Nether wart and blaze powder, or use dungeon books at an anvil. Throw pearlescent ore drops to a Sift singer for a small chance of Mending.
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
- **Управление:** настройки клавиш, FOV и сенсорных кнопок. `U` переключает захват мыши, `F2` сохраняет снимок без интерфейса, `F3` открывает отладку, а `F5` меняет вид: первое лицо, сзади и спереди. Кнопки снимка и смены вида есть на ПК и телефоне. Кнопка «Бег» расположена над джойстиком. `F3+B` включает хитбоксы, `F3+G` — границы чанков, `F3+F4` — выбор режима.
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

### 1.3.3

- **Portals:** Build a hollow 3×3 End portal with three frame blocks on each side (the corners stay empty). Insert all 12 Eyes of Ender to activate it. The End portal block can be placed in Creative. Nether portals support rectangular openings from 2 blocks wide and 3 high up to 21 by 21; obsidian corners are optional. Nether portal fields collapse when their frame breaks. The Nether arrival has no brick platform. Portal fields are animated, translucent and have their own sounds. Land mobs such as Blabs can cross portals.
- **Building and exploration:** Stairs join around corners; fences and new craftable walls connect to their neighbours. Dirt uses the turf palette. Cave spikes and icicles can hang or stand upright, fall when unsupported and hurt on impact. Craft a boat from five planks and use it on ordinary or pearlescent water. Clouds are visible farther away, and menus scroll on small landscape screens.
- **The End and combat:** Throw Ender Pearls to teleport. Harvest chorus flowers by hand and eat the fruit to teleport up to five blocks in the direction you are looking. Overworld Endermen no longer appear at world creation, need three blocks of clearance, take water damage, and only become hostile from eye contact or provocation. Snowballs and ice shards deal extra damage to Blazes. Throw fire charges to ignite blocks or light a Nether portal. Hit an incoming Ghast fireball to return it.
- **Nether:** Lava flows less far than water and moves faster in the Nether than elsewhere. New Basalt Deltas have more lava and spawn Magma Cubes. Nether forests have fuller trees and denser foliage. Nether gold ore has a netherrack texture. Ordinary and soul fire are animated.
- **Brewing:** Craft glass bottles and fill them with water, healing pearlescent water or dragon's breath. Breath clouds harm nearby creatures for 30 seconds; the bottled breath is not drinkable. Grow Nether wart on soul sand. Brew an awkward potion from water and wart, then add an ingredient; blaze powder fuels each step. Brewing and smelting grant experience.
- **Enchantments:** Apply books with experience at an anvil. Includes Silk Touch, Sharpness, Protection, Unbreaking, Efficiency, Infinity, Power, Fire Aspect / Flame and Mending. Mending repairs gear as you earn experience; it is a rare reward for bartering with a Sift singer. Other books appear in dungeon chests.
- **Fishing and swamps:** A successful catch in water has a 3% chance to yield an enchanted book instead of a fish. Mending remains a Sift barter reward. Lily pads grow on the surface of swamp water and can be picked up and placed on water sources.
- **Wood textures:** Sift and Nether logs and planks now show end grain on both ends. Nether end grain subtly shimmers; side textures are unchanged.
- **New workshop details:** The brewing stand has new textures and a clearer menu with fuel, recipe previews and progress. Potion bottles have distinct shapes and colors. Anvils use a 3D model. Mine redstone ore with an iron pickaxe or better for 2–4 dust; deposits are more common at lower depths. Craft torches and storage blocks from dust. Redstone has no circuits yet. Magma blocks appear near Nether lava and occasionally underwater in the Overworld, and only damage players standing on them without sneaking. Boats can be placed on land and travel more slowly there. Attacking a mob no longer mines the block behind it. Creative inventory has a trash slot, and cacti destroy dropped items.
- **Loading worlds:** Load file opens a valid save directly in the game, without another press of Play.
- **Frost construction:** Stacked walls join without gaps. Packed ice and snow have stairs, walls and slabs, including polished variants.
- **Loot and ore:** Generated chests in the Overworld and Nether have a chance to hold a music disc. Newly generated worlds have about a quarter less diamond ore; existing saves keep their original ore layout.
- **Boats and wildlife:** Craft a boat from five matching planks; each wood type has its own boat. Boats and mobs respond to local lighting. Small, fragile bats rarely appear in dark Overworld caves.
- **Sulfur caves:** New worlds can contain green sulfur pools. Sulfur releases green bubbles into the water and poisons swimmers. Add a sulfur block to an awkward potion to brew a Potion of Poison.
- **Farming:** Till soil with a hoe and plant wheat seeds found in tall grass. Water within five blocks keeps farmland wet and lets wheat grow; bone meal speeds it up. Dry farmland turns back into dirt and then grass. Craft bread from harvested wheat.
- **Nether performance:** Existing lava is calculated before the first render, newly placed lava spreads faster in the Nether, and chunk rebuilds are spread across frames. On first visits to a new Nether, Basalt Deltas have tall basalt columns instead of lavafalls; other biomes have fewer lavafalls. Existing Nether terrain is retained.
- **Fire and lava:** In Survival, lava and fire set the player alight for a few seconds. Water and fire resistance extinguish the flames. Under lava, orange fog sharply limits visibility.
- **Stack limits:** Equipment and tools, Ender Pearls, snowballs, ice shards, potions and enchanted books occupy one item per slot. Empty and filled bottles that are not potions stack up to 16.
- **Signs:** Craft signs from any of the seven wood types. Interact with either face to edit its text, and use a dye to color that face independently.
- **Player model:** The 1.8-block-tall avatar keeps its original Qubecraft skin and smoothly bends at the hips and knees when sneaking.
- **Water surfaces:** Removing a block restores a covered source in connected water and pearlescent water. Older shallow dents surrounded by sources render flat without changing streams.
- **Doors and trapdoors:** Craft trapdoors from all seven plank types, plus copper doors and trapdoors in four stages of oxidation. Apply honeycomb to stop oxidation; use an axe to remove wax or scrape away a stage.
- Existing saves keep their world size and player edits. To see the new Basalt Deltas lava distribution, create a new normal world.
