'use strict';
/* Localization */
const I18N={
 en:{
  play:'Play',cont:'Continue',save:'Save world',saved:'World saved',saveFail:'Save failed',
  worlds:'Worlds / New',exp:'Download',imp:'Load file',impOk:'World loaded!',impFail:'Invalid world file',
  opts:'Settings',openWeb:'Open in browser',done:'Done',
  dist:'Render distance',sens:'Camera sensitivity',hbar:'Hotbar slots',snd:'Sound',fog:'Fog',lang:'Language',
  jump:'Jump',drop:'Drop',brk:'Break',plc:'Place / Use',pause:'Pause',inv:'Inventory',craft:'Craft / Smelt',
  mode:'Game mode',surv:'Survival',crea:'Creative',spec:'Spectator',
  seed:'Seed (empty = random)',seedPh:'Random seed',create:'Create',cancel:'Back',
  dead:'You Died!',respawn:'Respawn',
  warn:'Telegram may clear local cache. Download your world to keep a backup.',
  items:['Hand','Grass','Dirt','Stone','Planks','Sand','Brick','Glass','Wood','Water','Leaves','Bedrock','Pickaxe','Axe','Sword','Apple','Bread','Raw Meat','Berry','Birch Wood','Birch Planks','Spruce Wood','Spruce Planks','Cobble','Coal Ore','Iron Ore','Gold Ore','Bookshelf','Red Block','Crafting Table','Furnace','Iron Ingot','Gold Ingot','Coal','Seaweed','Torch','Sponge','Shears','White Wool','Hay','Red Wool','Yellow Wool','Blue Wool','Tall Grass','Red Flower','Yellow Flower','Red Dye','Yellow Dye','Bed','Stairs','Slab','Hoe','Farmland','Fence','Fence Gate','Snow','Ice','Stick','Oak Door','Birch Door','Spruce Door','Cactus','Dead Bush']
 },
 uk:{
  play:'Грати',cont:'Продовжити',save:'Зберегти світ',saved:'Світ збережено',saveFail:'Не вдалося зберегти',
  worlds:'Світи / Новий',exp:'Завантажити',imp:'Відкрити файл',impOk:'Світ завантажено!',impFail:'Помилка файлу світу',
  opts:'Налаштування',openWeb:'Відкрити в браузері',done:'Готово',
  dist:'Дальність промальовки',sens:'Чутливість камери',hbar:'Слотів хотбару',snd:'Звук',fog:'Туман',lang:'Мова',
  jump:'Стрибок',drop:'Кинути',brk:'Зламати',plc:'Дія / Блок',pause:'Пауза',inv:'Інвентар',craft:'Крафт / Піч',
  mode:'Режим гри',surv:'Виживання',crea:'Креатив',spec:'Спектатор',
  seed:'Сід (порожньо = випадковий)',seedPh:'Випадковий сід',create:'Створити',cancel:'Назад',
  dead:'Ви загинули!',respawn:'Відродитися',
  warn:'Telegram може очистити кеш. Завантажте світ у файл для резервної копії.',
  items:['Рука','Трава','Земля','Камінь','Дошки','Пісок','Цегла','Скло','Дерево','Вода','Листя','Бедрок','Кайло','Сокира','Меч','Яблуко','Хліб','Сырое мясо','Ягода','Береза','Бер. дошки','Ялина','Ял. дошки','Кругляк','Вугілля','Залізо','Золото','Книги','Червоний','Верстак','Піч','Зал. злиток','Зол. злиток','Вугілля','Водорості','Смолоскип','Губка','Ножиці','Біла вовна','Сіно','Черв. вовна','Жовта вовна','Синя вовна','Трава','Мак','Кульбаба','Черв. барвник','Жовт. барвник','Ліжко','Сходи','Плита','Мотика','Рілля','Паркан','Хвіртка','Сніг','Лід','Палиця','Двері дуб','Двері береза','Двері ялина','Кактус','Сухий кущ']
 },
 ru:{
  play:'Играть',cont:'Продолжить',save:'Сохранить мир',saved:'Мир сохранён',saveFail:'Не удалось сохранить',
  worlds:'Миры / Новый',exp:'Скачать мир',imp:'Загрузить файл',impOk:'Мир загружен!',impFail:'Ошибка файла мира',
  opts:'Настройки',openWeb:'Открыть в браузере',done:'Готово',
  dist:'Дальность прорисовки',sens:'Чувствительность камеры',hbar:'Слотов хотбара',snd:'Звук',fog:'Туман',lang:'Язык',
  jump:'Прыжок',drop:'Выбросить',brk:'Сломать',plc:'Действие',pause:'Пауза',inv:'Инвентарь',craft:'Крафт / Печь',
  mode:'Режим игры',surv:'Выживание',crea:'Креатив',spec:'Спектатор',
  seed:'Сид (пусто = случайный)',seedPh:'Случайный сид',create:'Создать',cancel:'Назад',
  dead:'Вы погибли!',respawn:'Возродиться',
  warn:'Telegram может очистить кэш. Скачайте мир в файл для надёжного сохранения.',
  items:['Рука','Трава','Земля','Камень','Доски','Песок','Кирпич','Стекло','Дерево','Вода','Листья','Бедрок','Кирка','Топор','Меч','Яблоко','Хлеб','Сырое мясо','Ягода','Берёза','Бер. доски','Ель','Ел. доски','Булыжник','Уголь','Железо','Золото','Книги','Красный','Верстак','Печка','Жел. слиток','Зол. слиток','Уголь','Водоросли','Факел','Губка','Ножницы','Белая шерсть','Сено','Красн. шерсть','Жёлт. шерсть','Синяя шерсть','Трава','Мак','Одуванчик','Красн. краситель','Жёлт. краситель','Кровать','Ступеньки','Полублок','Мотыга','Грядка','Забор','Калитка','Снег','Лёд','Палка','Дверь дуб','Дверь берёза','Дверь ель','Кактус','Мёртвый куст']
 }
};

I18N.es={
 play:'Jugar',cont:'Continuar',save:'Guardar mundo',saved:'Mundo guardado',saveFail:'No se pudo guardar',
 worlds:'Mundos / Nuevo',exp:'Descargar mundo',imp:'Cargar archivo',impOk:'¡Mundo cargado!',impFail:'Archivo de mundo no válido',
 opts:'Ajustes',openWeb:'Abrir en el navegador',done:'Listo',dist:'Distancia de renderizado',sens:'Sensibilidad de la cámara',hbar:'Espacios de la barra rápida',snd:'Sonido',fog:'Niebla',lang:'Idioma',jump:'Saltar',drop:'Soltar',brk:'Romper',plc:'Colocar / Usar',pause:'Pausa',inv:'Inventario',craft:'Fabricar / Fundir',mode:'Modo de juego',surv:'Supervivencia',crea:'Creativo',spec:'Espectador',seed:'Semilla (vacío = aleatoria)',seedPh:'Semilla aleatoria',create:'Crear',cancel:'Atrás',dead:'¡Has muerto!',respawn:'Reaparecer',warn:'Telegram puede borrar la caché local. Descarga una copia de seguridad de tu mundo.',
 items:Object.assign(Object.create(I18N.en.items),['Mano','Hierba','Tierra','Piedra','Tablones','Arena','Ladrillo','Cristal','Tronco de roble','Agua','Hojas de roble','Roca madre','Pico','Hacha','Espada','Manzana','Pan','Carne cruda','Baya','Tronco de abedul','Tablones de abedul','Tronco de abeto','Tablones de abeto','Roca','Mena de carbón','Mena de hierro','Mena de oro','Estantería','Bloque rojo','Mesa de trabajo','Horno','Lingote de hierro','Lingote de oro','Carbón','Algas','Antorcha','Esponja','Tijeras','Lana blanca','Heno','Lana roja','Lana amarilla','Lana azul','Hierba alta','Amapola','Diente de león','Tinte rojo','Tinte amarillo','Cama','Escaleras','Losa de piedra','Azada','Tierra de cultivo','Valla','Puerta de valla','Nieve','Hielo','Palo','Puerta de roble','Puerta de abedul','Puerta de abeto','Cactus','Arbusto seco'])
};
const QC_BROWSER_SAVE_WARN={
 en:'Your browser may clear local data. Download your world to keep a backup.',
 ru:'Браузер может очистить локальные данные. Скачай мир, чтобы сохранить резервную копию.',
 uk:'Браузер може очистити локальні дані. Завантаж світ, щоб зробити резервну копію.',
 es:'Tu navegador puede borrar los datos locales. Descarga tu mundo para guardar una copia de seguridad.'
};
const sysLang=(safe(()=>tg.initDataUnsafe.user.language_code)||navigator.language||'en').slice(0,2);
const defLang=I18N[sysLang]?sysLang:'en';
