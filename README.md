[![Version](https://img.shields.io/badge/version-1.3.0-green.svg)](https://github.com/jerseydrush/qubecraft)
[![License](https://img.shields.io/badge/license-MIT-white.svg)](LICENSE)

# Qubecraft

Qubecraft is an independent fan project. It is not owned by, affiliated with, or endorsed by Mojang or Microsoft. Minecraft and associated marks belong to their respective owners.

[English](#english) | [Українська](#українська) | [Русский](#русский) | [Español](#español)

---

## English

**Qubecraft** is a lightweight 3D voxel sandbox game built with Three.js for **Telegram Mini Apps** and browsers.

### Features
- **Game Modes**: Survival (health, hunger, tools, crafting, furnace recipes, item drops, respawn), Creative (flight and full item catalogue), and Spectator (noclip).
- **Worlds**: 128×128×64 for new worlds, normal terrain, cave-free flat worlds, and single-biome worlds. Biomes include plains, desert, winter, ocean, jungle, and swamp.
- **Jungle**: Tropical logs, planks, doors, fences, gates, saplings, bamboo, vines, and pandas.
- **Mobs**: Passive animals and hostile zombies, skeletons, and creepers; surface hostiles can spawn at night.
- **Blocks & Items**: Tools, food, ores, TNT, plants, doors, fences, and other building blocks. Raw meat restores less hunger than cooked meat.
- **Controls**: Mouse-wheel hotbar selection, middle-click block picking, touch pick button, crouching, and selected-item name display.
- **Game Rules**: `/gamerule keepInventory true|false`, `/gamerule randomTickSpeed 0-5`, `/gamerule doDaylightCycle true|false`, and `/gamerule doWeatherCycle true|false`. Rules can also be configured when creating a world.
- **Chat & Commands**: `/time set day|night`, `/weather clear|rain|thunder`, `/gamemode`, `/give`, `/seed`, plus the `F3` debug overlay.
- **Local Save / Load**: Export and import worlds as JSON files.
- **Languages**: English, Українська, Русский, Español.


### 1.3.0: Nether and dungeons
- **Finding portals:** In the Overworld use an Eye of Ender or `/locate end` to find the underground stronghold. There is no prebuilt surface staircase. There are no surface stairs to Deep Dark; mine underground and listen for the Warden’s distant rumble. Use an Eye of Ender away from a portal frame to see the stronghold direction. Existing saves are supported.
- **Nether:** More lava, lava falls, distinct crimson and warped vegetation, dangerous bastions with gold and loot, fortress Blaze spawners, Ghasts and hoglins. Piglins barter with gold; gold armor keeps ordinary Piglins neutral, and attacking a zombified Piglin alerts nearby kin.
- **Underground:** Vertically layered cave biomes and treasure rooms with two chests and a monster spawner in newly generated worlds. The Warden responds to noise in Deep Dark instead of spawning automatically.
- **Building and storage:** Ordinary/double chests, shared Ender chests, egg-configured spawners, name tags and an anvil. Eight placed snow layers form a full snow block. Lava no longer hides nearby solid faces and burns loose items except netherite.
- **Controls:** `F3+B` toggles entity hitboxes, `F3+G` toggles chunk borders; hold `F3` and tap `F4` to choose a mode. Spectator can search the catalog but cannot take items. Hardcore worlds disallow respawning. A blank seed creates a fresh random world.
- **Sift:** Restored return portal, smoother islands, inset pools and pearlescent waterfalls. Explore the lower landscape, listen to friendly Singers and mine pearl ore to craft fast, durable pearlescent equipment. Survival tools and armor now wear down and retain their condition.
- **Axolotls:** Mossy cave pools have clay beds and axolotls. Clay can also be found under surface water in new worlds.

### 1.2.0: Caves and dimensions
- **Controls:** Set FOV and desktop hotkeys in Options. Press `U` to toggle pointer capture without pausing (rebindable). On touch screens, adjust the joystick and action buttons separately. The pause button stays clear in landscape.
- **New worlds:** 128×128×64 terrain, rocky Mountains with higher snow cover, and ordinary, mossy, dripstone, icy, sulfur and dark caves. Some new caves contain small springs. Existing saves keep their original generator and size; export a JSON backup before updating.
- **Survival progression:** Mix water with lava to make obsidian or cobblestone. Light an obsidian portal to reach the Nether. Craft Eyes of Ender from pearls and blaze powder, then use them in the underground End portal. Visit a dark cave and use the note-block puzzle to reach Sift.
- **Finding the vaults:** In a new non-flat world, use `/locate end` or `/locate sift` for coordinates. In a Sift vault, play the left, middle and right note blocks in order before the timer expires. After defeating the dragon, the exit opens; place four End Crystals around the exit to summon it again.
- **Audio and light:** New biome ambience, optional sound captions, an original synthesized menu tune, note blocks, a jukebox with original generated records, and hanging or standing lanterns.
- **Tools and building:** Six tool materials from wood to netherite. Fish with a rod and reel in when the float dips. Craft bowls, mushroom stew and fish soup, or choose a bed color by matching its wool. Water and lava are animated. Winter grass looks snowy even before snow layers accumulate. Clear and tinted panes connect, and items use custom pixel-art icons.
- **More to explore:** Taiga has spruce, foxes, wild berries, mushrooms and podzol. Rabbits have several coats. Look for amethyst geodes underground and ancient debris and gold in the Nether.
- **Languages:** English, Ukrainian, Russian and Spanish.

### 1.1.0 - World transitions
- Bamboo grows from the ground; unsupported bamboo is cleaned up on world load.
- Sky, fog and precipitation blend across biome boundaries. New terrain has softer edges; existing saves keep their original generator.
- The main menu uses an animated, blurred panorama rendered from real voxel terrain. The pause menu still shows the active world.
- A torch takes about eight seconds to melt adjacent ice. The torch breaks and the new water source flows. Mining ice leaves no water.
- Creative inventories have multilingual search. Ctrl-click or touch and hold to take 64 items, and Ctrl+Q or hold the drop button to drop the full selected stack. Dropping items removes them from creative inventory, too.
- Glass borders connect; furnaces briefly emit light after smelting; held torches have a narrow model. Stone and all wood slabs fit in either half-block and matching halves form a full block.
- All logs have end grain, and exposed ground accumulates up to eight snow layers during snowfall.
- Players in Survival and mobs take damage after falling more than three blocks, except when landing in water.
- Lava flows and has a lowered, graduated surface. Hay has a straw texture, bedrock can be broken in Creative, and seaweed can be harvested. Leaf blocks have individual species and snowy variants.

- Hold Shift to sneak safely at ledges. Tap, release, then press and hold Shift (or the mobile crouch button) to crawl through gaps down to about 0.9 blocks. Hands show the selected item.
- Holding the break button mines consecutive blocks. F3 shows local weather and rules changed from defaults. Escape or the close button restores controls after chat.
- Added 13 spawn eggs. Creative middle-click on a mob puts its egg into your hotbar; eggs spawn mobs that are saved with the world.
- Shearing drops 1–3 matching wool and removes the fleece until the sheep grazes or enough time passes.
- Swamp water blends to brown, and vines can hang from blocks and grow downward. Biome selection appears only in Single biome worlds. Zombies and skeletons burn in daylight and have more health. Fish spawn only in water, including in flat worlds.

### 1.0.9a – Stability update
- Fixed a terrain-generation reference error, world creation settings, world boundaries, and invalid item IDs.
- Snowy foliage uses pale leaf textures on every side, with a separate snow tile only on an exposed upper face. Works for oak, birch, spruce, and tropical foliage in cold terrain.
- Grouped creative inventory and a “My items” tab; expanded wool and dye colors. The active hotbar is saved with the world.
- Two-block horizontal beds, one-block fences/gates, and two-block vertical doors; middle-click/touch picking works even if all hotbar slots are full.
- Smelting requires a furnace and coal. Raw meat restores 3 hunger points; cooked meat restores 8. Fixed missing item icons and tropical crafting recipes.
- Sand and gravel animate when falling and drop as items when they hit a torch. TNT ignites next to lava; leaves decay when no nearby log remains.
- Game rules are persisted; randomTickSpeed 0–5 scales the day/weather timers and leaf/sapling updates (not player movement). Day and weather can be paused separately.
- Legacy 1.0.8 saves retain their old terrain generator; download a JSON backup before replacing the game file. Old 1.0.9 saves are loaded using the corrected generator and retain edited blocks; unedited terrain may change.
- A lightweight 3D main-menu preview is separate from saved game data.

### Installation and testing
Replace the hosted `index.html` with the new HTML file, keeping the old file as a backup. The game still uses its existing Telegram and Three.js CDN scripts, so internet access is required to load them. The local save key remains unchanged on the same hosting origin.
JavaScript syntax and automated game-logic tests were run using Node.js and the Three.js library with a simulated DOM and renderer. Actual WebGL rendering, phone gestures, audio playback and Telegram Mini App integration were not tested in a real browser/device.


---

## Українська

**Qubecraft** — легка 3D-воксельна пісочниця на Three.js для **Telegram Mini Apps** та браузерів.

### Особливості
- **Режими гри**: Виживання (здоровʼя, голод, інструменти, крафт, рецепти печі, випадіння предметів), Креатив (політ і повний каталог предметів) та Спектатор.
- **Світи**: Нові світи 128×128×64, звичайний рельєф, плаский світ або світ з одним біомом. Є рівнини, пустелі, зимові біоми, океани, джунглі та болота.
- **Джунглі**: Тропічна деревина, дошки, двері, паркани, хвіртки, саджанці, бамбук, ліани та панди.
- **Моби**: Мирні тварини та ворожі зомбі, скелети й кріпери; ворожі моби можуть зʼявлятися на поверхні вночі.
- **Блоки та предмети**: Інструменти, їжа, руди, TNT, рослини, двері, паркани та будівельні блоки. Сира їжа відновлює менше ситості, ніж приготована.
- **Керування**: Вибір блока колесом миші, вибір блока середньою кнопкою, окрема кнопка на сенсорному екрані, підкрадання та назва вибраного предмета.
- **Правила гри**: `/gamerule keepInventory true|false`, `/gamerule randomTickSpeed 0-5`, `/gamerule doDaylightCycle true|false`, `/gamerule doWeatherCycle true|false`. Правила можна налаштувати під час створення світу.
- **Команди**: `/time`, `/weather`, `/gamemode`, `/give`, `/seed`, а також меню налагодження `F3`.
- **Збереження**: Експорт та імпорт світів у JSON.
- **Мови**: English, Українська, Русский, Español.


### 1.3.0: Незер і скарбниці
- `/locate end` показує наземний вхід; Темні глибини можна знайти за звуком під час копання; око Енду вказує шлях. Є гасти, гогліни, небезпечніші бастіони, спавнери, скрині та ковадло.
- `F3+G` показує межі чанків, а `F3+F4` відкриває перемикання режиму. У хардкорі не можна відродитися. Вісім шарів снігу утворюють повний блок.

### 1.2.0: Печери та виміри
- У налаштуваннях можна змінити поле зору, клавіші на ПК та розташування мобільних кнопок.
- Нові світи мають розмір 128×128×64, гори зі снігом на висоті та кілька видів печер. Старі світи зберігають свій генератор і розмір.
- Додано Нижній світ, Край і Сіфт, нових мобів і босів, досвід, музичні блоки, платівки, ліхтарі та іспанський переклад. Є тайга, аметистові жеоди, риболовля, кольорові ліжка, субтитри звуків і анімовані вода та лава.

### 1.1.0 - Переходи між біомами
- Бамбук росте із землі. Небо, туман і опади змінюються плавніше. М’якші межі рельєфу діють у нових світах.
- У головному меню показано розмиту рухому панораму справжнього ігрового рельєфу. У меню паузи видно поточний світ.
- Смолоскип плавить сусідній лід приблизно за вісім секунд, ламається, а вода розтікається. Зламаний лід не залишає води.
- Творчий інвентар має багатомовний пошук. Ctrl або довге натискання дає змогу взяти 64 предмети чи викинути весь стак. Викинуті предмети зникають з інвентарю.
- Рамки скла з’єднуються. Активна піч коротко світиться, а смолоскип у руці має тонку модель. Кам’яні й дерев’яні плити можна ставити в обидві половини блока.
- На торцях колод видно річні кільця; під час снігопаду сніг накопичується до восьми шарів.
- У виживанні гравець і моби отримують шкоду від падіння з висоти понад три блоки, крім приземлення у воду.
- Лава розтікається; сіно має нову текстуру, корінну породу можна ламати в творчому режимі, а водорості можна збирати. Листя кожного дерева має звичайний і засніжений варіанти.

- Присідання захищає від падіння з краю, а подвійне натискання з утриманням дає змогу проповзти у прохід заввишки близько 0,9 блока. У руці видно вибраний предмет.
- Утримання кнопки ламання руйнує блоки поспіль. F3 показує погоду й змінені правила. Закриття чату повертає керування.
- Додано 13 яєць виклику. У творчому режимі середня кнопка миші на мобі вибирає його яйце.
- Вівця дає 1–3 блоки вовни її кольору. Повторна стрижка можлива після відростання вовни.
- Вода в болотах коричнева, а ліани звисають із блоків і ростуть донизу. Вибір біому доступний лише в однобіомному світі. Зомбі й скелети горять на сонці та мають більше здоров’я. Риби з’являються лише у воді, зокрема в пласких світах.

### 1.0.9a – Оновлення стабільності
- Виправлено генерацію, налаштування світу, некоректні ID предметів та збереження хотбару.
- Біле листя засніжених дерев має окрему снігову текстуру лише на відкритій верхній грані; працює для дуба, берези, ялини й тропічних дерев.
- Категорії творчого інвентарю, вкладка власних речей, нові кольори вовни та тропічні конструкції.
- Плавне падіння піску й гравію, випадіння на смолоскипі, займання TNT від лави, приготування м’яса в печі.
- Старі світи 1.0.8 використовують старий генератор; у 1.0.9 незмінені блоки можуть відрізнятися. Перед заміною файлу збережіть резервну копію JSON.
- Перевірено синтаксис і логіку в Node.js із Three.js; графіку WebGL та Telegram на реальному пристрої ще не перевірено.


---

## Русский

Qubecraft — независимый фанатский проект. Игра не принадлежит Mojang или Microsoft, не связана с ними и не одобрена ими.

**Qubecraft** — лёгкая 3D-воксельная песочница на Three.js для **Telegram Mini Apps** и браузеров.

### Особенности
- **Режимы игры**: Выживание (здоровье, голод, инструменты, крафт, рецепты печи, выпадение предметов), Креатив (полёт и полный каталог предметов) и Спектатор.
- **Миры**: Новые миры 128×128×64, обычная генерация, плоский мир или мир из одного выбранного биома. Добавлены джунгли и болота наряду с равнинами, пустынями, зимними биомами и океаном.
- **Джунгли**: Тропические брёвна, доски, двери, заборы, калитки, саженцы, бамбук, лианы и панды.
- **Мобы**: Мирные животные и враждебные зомби, скелеты и криперы; враждебные мобы могут появляться на поверхности ночью.
- **Блоки и предметы**: Инструменты, еда, руды, TNT, растения, двери, заборы и строительные блоки. Сырая еда восстанавливает меньше сытости, чем приготовленная.
- **Управление**: Выбор блока колёсиком мыши, пипетка средней кнопкой мыши, отдельная кнопка на телефонах, подкрадывание и название выбранного предмета.
- **Правила игры**: `/gamerule keepInventory true|false`, `/gamerule randomTickSpeed 0-5`, `/gamerule doDaylightCycle true|false`, `/gamerule doWeatherCycle true|false`. Правила также настраиваются при создании мира.
- **Команды**: `/time`, `/weather`, `/gamemode`, `/give`, `/seed`, а также меню отладки `F3`.
- **Сохранение**: Экспорт и импорт миров в JSON-файл.
- **Языки**: English, Українська, Русский, Español.


### 1.3.0: Незер и сокровищницы
- **Как найти порталы:** Готовых лестниц с поверхности нет. В обычном мире `/locate end` показывает координаты подземной крепости. В Deep Dark нет готовой лестницы: при копании рядом с залом слышен приглушённый гул вардена. Око Эндера указывает направление до крепости. Это работает и в старых сохранениях.
- **Незер:** Стало больше лавы, появились лавопады, гасты и хоглины. В бастионах есть золото, лава и сундуки; в крепостях стоят спавнеры ифритов. Пиглины торгуются за золото и не нападают, если на игроке есть хотя бы одна часть золотой брони. Удар по свинозомби поднимает тревогу среди ближайших свинозомби.
- **Подземелья:** Пещерные биомы меняются с глубиной. В новых мирах есть сокровищницы с двумя сундуками и спавнером. Варден появляется в Deep Dark только при шуме.
- **Блоки и предметы:** Добавлены обычные, двойные и эндер-сундуки, наковальня и бирки. Спавнер можно настроить яйцом моба. Восемь уложенных слоёв снега образуют снежный блок. Лава больше не открывает просветы сквозь блоки и сжигает выброшенные вещи, кроме незеритовых.
- **Управление:** `F3+B` показывает хитбоксы, `F3+G` показывает границы чанков, `F3+F4` открывает выбор режима. В наблюдателе доступен поиск по каталогу без взятия вещей. В хардкоре нельзя возрождаться. Пустой сид создаёт новый случайный мир. `F2` или кнопка камеры на телефоне делает чистый PNG со скрытым интерфейсом.
- **Сифт:** Портал возврата достроен. На островах есть внутренние водоёмы, редкие водопады, больше растений и певцы. Внизу тоже растут деревья и трава. Перламутровая руда даёт быстрые прочные инструменты и броню; у инструментов и брони в выживании теперь есть прочность. Броню можно сделать из тех же материалов, что и инструменты, а из осколка аметиста и двух золотых слитков крафтится подзорная труба.
- **Аксолотли:** В новых мирах аксолотли появляются в моховых пещерах рядом с глиной и водой. Глина встречается и под водой на поверхности. В моховых пещерах растут цветущие азалии; ковры можно сделать из мха или шерсти.
- **Медь, пчёлы и слизни:** В новых обычных мирах можно добыть медь. Из неё делаются блоки, факелы, сундуки, громоотвод и снаряжение. Соты защищают медь от окисления. Блок слизи пружинит, а вдоль медового блока можно скользить вниз.
- **Яйцо дракона:** После победы над драконом яйцо телепортируется при щелчке. Если дать ему упасть на факел, оно выпадет предметом. Портал возврата оставляет игрока рядом с порталом Края в обычном мире.

### 1.2.0: Пещеры и измерения
- В настройках можно изменить FOV и клавиши на ПК. На телефоне джойстик и кнопки действий настраиваются отдельно, а в горизонтальном режиме не перекрывают паузу.
- Новые миры имеют размер 128×128×64. Добавлены горы, где снег гуще на высоте, редкие подземные источники и моховые, сталактитовые, ледяные, серные и тёмные пещеры. Старые миры сохраняют прежний размер и генератор.
- Вода и лава образуют булыжник или обсидиан. Обсидиановая рама ведёт в Незер, жемчуг и порошок ифритов нужны для ока Эндера, а подземная рама с глазами открывает Край.
- В тёмной пещере есть варден и музыкальная загадка для входа в Сифт. Добавлены нотные блоки, проигрыватель, пластинки с оригинальными мелодиями, фонари и новые звуки окружения.
- Добавлены тайга с елями, подзолом, лисами, ягодами и грибами, кролики разных окрасов и жеоды аметиста. В новых обычных мирах деревья не укореняются в песке, а границы биомов переходят мягче.
- Есть инструменты из дерева, камня, железа, золота, алмазов и незерита. Древние обломки и золото можно найти под землёй в Незере. Удочку подсекай, когда поплавок дёрнется. Из мисок получаются грибное рагу и рыбный суп, а кровати окрашиваются по шерсти.
- День, ночь и осадки сменяются плавнее; вода и лава анимированы. В меню играет оригинальная мелодия, субтитры звуков включаются в настройках. На ПК `U` переключает захват курсора без паузы.
- Зимняя трава выглядит заснеженной даже без слоя снега. Обычные и цветные стёкла и панели соединяются, а предметы используют пиксельные значки.
- В новом неплоском мире `/locate end` и `/locate sift` покажут координаты подземных залов. Портал в Сифт открывается быстрым нажатием нотных блоков слева направо. После победы над драконом откроется выход; поставить четыре кристалла вокруг него можно для повторного призыва.
- Добавлен испанский перевод. Перед обновлением можно экспортировать мир в JSON.

### 1.1.0 - Переходы между биомами
- Бамбук растёт из земли. Небо, туман и осадки меняются плавнее. Плавные границы рельефа действуют в новых мирах.
- В главном меню видна размытая движущаяся панорама настоящего игрового рельефа. В меню паузы остаётся текущий мир.
- Факел растапливает соседний лёд примерно за восемь секунд, ломается, и вода растекается. При ломании льда вода не появляется.
- В креативе появился поиск на трёх языках. Ctrl+клик или долгое нажатие берёт 64 предмета, Ctrl+Q или удержание кнопки выброса выкидывает весь стак. Выброшенные предметы исчезают из инвентаря и в креативе.
- У соединённого стекла нет внутренних рамок. Печь ненадолго светится после плавки, а факел в руке имеет тонкую 3D-модель. Каменные и деревянные плиты ставятся в обе половины блока.
- На торцах брёвен видны годичные кольца; во время снегопада снег нарастает до восьми слоёв.
- Игрок в выживании и мобы получают урон от падения с высоты больше трёх блоков, кроме приземления в воду.
- Лава растекается; у сена новая текстура, бедрок можно ломать в креативе, а водоросли можно добывать. У листвы каждой породы свои обычные и заснеженные блоки.

- Приседание защищает от падения с края. Два быстрых нажатия с удержанием второго включают ползание в проходах высотой около 0,9 блока. Выбранный предмет виден в руке.
- Удержание кнопки ломания добывает блоки подряд. F3 показывает погоду и изменённые правила, а закрытие чата возвращает управление.
- Добавлено 13 яиц призыва. В креативе средняя кнопка по мобу выбирает его яйцо.
- При стрижке выпадает 1–3 блока шерсти цвета овцы. Повторная стрижка возможна после отрастания шерсти.
- Болотная вода становится коричневой. Лианы свисают с блоков и растут вниз. Выбор биома доступен только для Single biome. Зомби и скелеты горят на солнце и имеют больше здоровья. Рыбы появляются только в воде, в том числе в плоских мирах.

### 1.0.9a – Обновление стабильности
- Исправлены ошибки генератора, сброс настроек при создании мира, неверные ID предметов и сохранение хотбара.
- Заснеженная листва всех видов имеет белые боковые грани, а отдельная снежная текстура используется только на открытой верхней грани. Это касается дуба, берёзы, ели и тропических деревьев.
- Творческий инвентарь разделён на категории, добавлена вкладка «Мои вещи» и новые цвета шерсти и красителей.
- Тропические двери, заборы, калитки и саженцы. Заборы и калитки занимают одну ячейку по высоте; двери — две. Новые кровати занимают две ячейки по горизонтали (вдоль оси Z).
- Пипетка работает при заполненном хотбаре; добавлена мобильная кнопка приседания.
- Песок и гравий плавно падают и превращаются в предмет при падении на факел. TNT загорается рядом с лавой. Листва постепенно опадает при отсутствии близкого ствола.
- Сырая еда восстанавливает 3 единицы голода, жареное мясо — 8. Для жарки требуются печь и уголь.
- Скорость `randomTickSpeed` 0–5 управляет таймерами дня, погоды, роста саженцев и опадания листвы, а не скоростью движения игрока. Смена дня и ночи и погода отключаются отдельно.
- Сохранения 1.0.8 используют старый генератор; в 1.0.9 исправленный генератор может изменить нетронутые блоки. Обязательно скачайте резервную копию мира перед обновлением. Изменённые блоки сохраняются по прежним координатам.
- В главном меню есть отдельное трёхмерное превью, не изменяющее сохранённый мир.

### Как установить
Замените размещённый на сервере `index.html` новым HTML-файлом, предварительно скачав резервную копию мира. Игра использует прежние CDN для загрузки Three.js и Telegram Web App. При том же адресе сайта ключ локального сохранения не изменён.

### Проверка
Проверка синтаксиса JavaScript и автоматические проверки игровой логики выполнялись через Node.js с настоящей библиотекой Three.js и имитацией DOM/рендера. Визуальное отображение WebGL, управление жестами, воспроизведение звуков и работу Telegram Mini App на реальных устройствах ещё необходимо проверить.

---

## Español

Qubecraft es un juego independiente de construcción y supervivencia en vóxeles, disponible en navegador y como miniaplicación de Telegram. No es un producto de Mojang ni de Microsoft y no está afiliado a ellas.

### Versión 1.3.0
- Nuevas mazmorras, bastiones, cofres, generadores y dificultad Extremo. Usa `/locate end` para encontrar la fortaleza subterránea sin escaleras desde la superficie. Busca las profundidades oscuras bajo tierra y escucha al Warden.

### Versión 1.2.0
- Ajustes de campo de visión, teclas personalizables y posición de los controles táctiles.
- Nuevos mundos de 128×128×64, montañas nevadas y cuevas con biomas distintos. Las partidas anteriores conservan su tamaño y su generación.
- Viaja al Nether, al End y a Sift. Hay nuevos jefes, experiencia, bloques musicales, discos, faroles y subtítulos de sonido. Explora la taiga y las geodas, pesca, fabrica herramientas y camas de colores, y mira la animación del agua y la lava.
- Abre `index.html` en el navegador. Exporta tu partida en JSON si quieres guardar una copia antes de actualizar.

### 1.3.0 · Player and planting
- The inventory has dedicated helmet, chestplate, leggings and boots slots. In Appearance, preview the original Qubecraft avatar or load a 64×64 or 64×32 PNG skin. Skins stay in your browser.
- Picked-up items briefly show their localized name. In chat, ↑ recalls a previous command and ↓ returns to your draft.
- Plant chorus on end stone, Nether fungi on their native soils, Sift flowers on Sift terrain, and flowering azalea on moss. End portal blocks and frames cannot be mined in Survival.
- Harvest ripe taiga berries with the use button. Golden apples require a regular apple and eight gold ingots; enchanted golden apples use eight gold blocks instead.
