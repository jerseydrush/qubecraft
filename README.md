[![Version](https://img.shields.io/badge/version-1.0.9a-green.svg)](https://github.com/jerseydrush/qubecraft)
[![License](https://img.shields.io/badge/license-MIT-white.svg)](LICENSE)

# Qubecraft

[English](#english) | [Українська](#українська) | [Русский](#русский)

---

## English

**Qubecraft** is a lightweight 3D voxel sandbox game built with Three.js for **Telegram Mini Apps** and browsers.

### Features
- **Game Modes**: Survival (health, hunger, tools, crafting, furnace recipes, item drops, respawn), Creative (flight and full item catalogue), and Spectator (noclip).
- **Worlds**: 96×96×48 worlds, normal terrain, cave-free flat worlds, and single-biome worlds. Biomes include plains, desert, winter, ocean, jungle, and swamp.
- **Jungle**: Tropical logs, planks, doors, fences, gates, saplings, bamboo, vines, and pandas.
- **Mobs**: Passive animals and hostile zombies, skeletons, and creepers; surface hostiles can spawn at night.
- **Blocks & Items**: Tools, food, ores, TNT, plants, doors, fences, and other building blocks. Raw meat restores less hunger than cooked meat.
- **Controls**: Mouse-wheel hotbar selection, middle-click block picking, touch pick button, crouching, and selected-item name display.
- **Game Rules**: `/gamerule keepInventory true|false`, `/gamerule randomTickSpeed 0-5`, `/gamerule doDaylightCycle true|false`, and `/gamerule doWeatherCycle true|false`. Rules can also be configured when creating a world.
- **Chat & Commands**: `/time set day|night`, `/weather clear|rain|thunder`, `/gamemode`, `/give`, `/seed`, plus the `F3` debug overlay.
- **Local Save / Load**: Export and import worlds as JSON files.
- **Languages**: English, Українська, Русский.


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
- **Світи**: Розмір 96×96×48, звичайний рельєф, плаский світ або світ з одним біомом. Є рівнини, пустелі, зимові біоми, океани, джунглі та болота.
- **Джунглі**: Тропічна деревина, дошки, двері, паркани, хвіртки, саджанці, бамбук, ліани та панди.
- **Моби**: Мирні тварини та ворожі зомбі, скелети й кріпери; ворожі моби можуть зʼявлятися на поверхні вночі.
- **Блоки та предмети**: Інструменти, їжа, руди, TNT, рослини, двері, паркани та будівельні блоки. Сира їжа відновлює менше ситості, ніж приготована.
- **Керування**: Вибір блока колесом миші, вибір блока середньою кнопкою, окрема кнопка на сенсорному екрані, підкрадання та назва вибраного предмета.
- **Правила гри**: `/gamerule keepInventory true|false`, `/gamerule randomTickSpeed 0-5`, `/gamerule doDaylightCycle true|false`, `/gamerule doWeatherCycle true|false`. Правила можна налаштувати під час створення світу.
- **Команди**: `/time`, `/weather`, `/gamemode`, `/give`, `/seed`, а також меню налагодження `F3`.
- **Збереження**: Експорт та імпорт світів у JSON.
- **Мови**: English, Українська, Русский.


### 1.0.9a – Оновлення стабільності
- Виправлено генерацію, налаштування світу, некоректні ID предметів та збереження хотбару.
- Біле листя засніжених дерев має окрему снігову текстуру лише на відкритій верхній грані; працює для дуба, берези, ялини й тропічних дерев.
- Категорії творчого інвентарю, вкладка власних речей, нові кольори вовни та тропічні конструкції.
- Плавне падіння піску й гравію, випадіння на смолоскипі, займання TNT від лави, приготування м’яса в печі.
- Старі світи 1.0.8 використовують старий генератор; у 1.0.9 незмінені блоки можуть відрізнятися. Перед заміною файлу збережіть резервну копію JSON.
- Перевірено синтаксис і логіку в Node.js із Three.js; графіку WebGL та Telegram на реальному пристрої ще не перевірено.


---

## Русский

**Qubecraft** — лёгкая 3D-воксельная песочница на Three.js для **Telegram Mini Apps** и браузеров.

### Особенности
- **Режимы игры**: Выживание (здоровье, голод, инструменты, крафт, рецепты печи, выпадение предметов), Креатив (полёт и полный каталог предметов) и Спектатор.
- **Миры**: Размер 96×96×48, обычная генерация, плоский мир или мир из одного выбранного биома. Добавлены джунгли и болота наряду с равнинами, пустынями, зимними биомами и океаном.
- **Джунгли**: Тропические брёвна, доски, двери, заборы, калитки, саженцы, бамбук, лианы и панды.
- **Мобы**: Мирные животные и враждебные зомби, скелеты и криперы; враждебные мобы могут появляться на поверхности ночью.
- **Блоки и предметы**: Инструменты, еда, руды, TNT, растения, двери, заборы и строительные блоки. Сырая еда восстанавливает меньше сытости, чем приготовленная.
- **Управление**: Выбор блока колёсиком мыши, пипетка средней кнопкой мыши, отдельная кнопка на телефонах, подкрадывание и название выбранного предмета.
- **Правила игры**: `/gamerule keepInventory true|false`, `/gamerule randomTickSpeed 0-5`, `/gamerule doDaylightCycle true|false`, `/gamerule doWeatherCycle true|false`. Правила также настраиваются при создании мира.
- **Команды**: `/time`, `/weather`, `/gamemode`, `/give`, `/seed`, а также меню отладки `F3`.
- **Сохранение**: Экспорт и импорт миров в JSON-файл.
- **Языки**: English, Українська, Русский.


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

