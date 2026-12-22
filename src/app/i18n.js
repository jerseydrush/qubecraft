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

// Translations for shared multiplayer and command messages.
const QC_EXTRA_TRANSLATIONS={
 "Multiplayer": [
  "Багатокористувацька гра",
  "Multijugador"
 ],
 "Player": [
  "Гравець",
  "Jugador"
 ],
 "Direct IP / LAN": [
  "Прямий IP / LAN",
  "IP directa / LAN"
 ],
 "Room code / Relay": [
  "Код кімнати / ретранслятор",
  "Código de sala / repetidor"
 ],
 "Custom server": [
  "Власний сервер",
  "Servidor personalizado"
 ],
 "Nickname": [
  "Псевдонім",
  "Apodo"
 ],
 "Address": [
  "Адреса",
  "Dirección"
 ],
 "Room code": [
  "Код кімнати",
  "Código de sala"
 ],
 "Relay address": [
  "Адреса ретранслятора",
  "Dirección del repetidor"
 ],
 "Server address": [
  "Адреса сервера",
  "Dirección del servidor"
 ],
 "Room key (optional)": [
  "Ключ кімнати (необов'язково)",
  "Clave de sala (opcional)"
 ],
 "Use a room code if the server has several worlds.": [
  "Якщо на сервері кілька світів, введи код кімнати.",
  "Introduce un código de sala si el servidor tiene varios mundos."
 ],
 "Common relay": [
  "Загальний ретранслятор",
  "Repetidor común"
 ],
 "Server info": [
  "Інформація про сервер",
  "Información del servidor"
 ],
 "Find LAN worlds": [
  "Знайти світи в LAN",
  "Buscar mundos en LAN"
 ],
 "Create room": [
  "Створити кімнату",
  "Crear sala"
 ],
 "Join": [
  "Приєднатися",
  "Unirse"
 ],
 "Copy address / invite": [
  "Копіювати адресу / запрошення",
  "Copiar dirección / invitación"
 ],
 "Leave room": [
  "Вийти з кімнати",
  "Salir de la sala"
 ],
 "Back": [
  "Назад",
  "Atrás"
 ],
 "Room code: ": [
  "Код кімнати: ",
  "Código de sala: "
 ],
 "Create a room and share its code or invite link.": [
  "Створи кімнату й надішли другу код або посилання.",
  "Crea una sala y comparte su código o enlace de invitación."
 ],
 "Play on the same network or VPN.": [
  "Грайте в одній мережі або через VPN.",
  "Juega en la misma red o VPN."
 ],
 "Enter your server address to create or join a room.": [
  "Введи адресу свого сервера, щоб створити кімнату або приєднатися.",
  "Introduce la dirección de tu servidor para crear una sala o unirte a ella."
 ],
 "No common relay configured. You can enter your server address below.": [
  "Загальний ретранслятор не налаштовано. Нижче можна ввести адресу свого сервера.",
  "No hay un repetidor común configurado. Puedes introducir la dirección de tu servidor abajo."
 ],
 "LAN requires the local Qubecraft server. Open its address in this browser.": [
  "Для LAN потрібен локальний сервер Qubecraft. Відкрий його адресу в браузері.",
  "LAN requiere un servidor local de Qubecraft. Abre su dirección en este navegador."
 ],
 "No connection. Check the server, address and network.": [
  "Немає з'єднання. Перевір сервер, адресу та мережу.",
  "Sin conexión. Comprueba el servidor, la dirección y la red."
 ],
 "No LAN rooms found.": [
  "Кімнат у LAN не знайдено.",
  "No se encontraron salas en LAN."
 ],
 "This HTTPS page cannot open ws://. Use WSS through a TLS reverse proxy, Cloudflare Tunnel or ngrok. For LAN, open the local HTTP page.": [
  "Ця HTTPS-сторінка не може відкрити ws://. Використовуй WSS через TLS-проксі, Cloudflare Tunnel або ngrok. Для LAN відкрий локальну HTTP-сторінку.",
  "Esta página HTTPS no puede abrir ws://. Usa WSS mediante un proxy inverso TLS, Cloudflare Tunnel o ngrok. Para LAN, abre la página HTTP local."
 ],
 "Recent servers": [
  "Нещодавні сервери",
  "Servidores recientes"
 ],
 "No common relay is configured for this build. Enter a server address.": [
  "У цій збірці загальний ретранслятор не налаштовано. Введи адресу сервера.",
  "Esta versión no tiene un repetidor común configurado. Introduce una dirección de servidor."
 ],
 "Enter a server address.": [
  "Введи адресу сервера.",
  "Introduce la dirección del servidor."
 ],
 "Checking server…": [
  "Перевірка сервера…",
  "Comprobando servidor…"
 ],
 "Online: ": [
  "У мережі: ",
  "En línea: "
 ],
 "Key required": [
  "Потрібен ключ",
  "Se requiere clave"
 ],
 "Seed for new worlds: ": [
  "Зерно для нових світів: ",
  "Semilla para mundos nuevos: "
 ],
 "Server metadata unavailable. You can still try to connect.": [
  "Відомості про сервер недоступні. Можна спробувати підключитися.",
  "No hay información del servidor. Aun así, puedes intentar conectarte."
 ],
 "Server world": [
  "Світ сервера",
  "Mundo del servidor"
 ],
 "Copied": [
  "Скопійовано",
  "Copiado"
 ],
 "Enter a relay address.": [
  "Введи адресу ретранслятора.",
  "Introduce la dirección del repetidor."
 ],
 "Enter a room code.": [
  "Введи код кімнати.",
  "Introduce el código de sala."
 ],
 "Online world": [
  "Мережевий світ",
  "Mundo en línea"
 ],
 "Open a local world first.": [
  "Спочатку відкрий локальний світ.",
  "Abre primero un mundo local."
 ],
 "Hardcore worlds are single-player in this version.": [
  "У цій версії хардкорні світи доступні лише для одного гравця.",
  "En esta versión, los mundos extremos son solo para un jugador."
 ],
 "Connecting…": [
  "Підключення…",
  "Conectando…"
 ],
 "Session moved to another tab": [
  "Сесію перенесено в іншу вкладку",
  "La sesión pasó a otra pestaña"
 ],
 "Reconnecting…": [
  "Повторне підключення…",
  "Reconectando…"
 ],
 "Room closed": [
  "Кімнату закрито",
  "Sala cerrada"
 ],
 "Players": [
  "Гравці",
  "Jugadores"
 ],
 "Nobody online": [
  "Нікого немає в мережі",
  "No hay nadie en línea"
 ],
 "Cheats are disabled by the host.": [
  "Хост вимкнув чити.",
  "El anfitrión ha desactivado los trucos."
 ],
 "Only the host or an operator can run that command.": [
  "Цю команду може виконати лише хост або оператор.",
  "Solo el anfitrión o un operador pueden ejecutar ese comando."
 ],
 "The saved server world could not be opened. Nothing was overwritten.": [
  "Не вдалося відкрити збережений світ сервера. Нічого не перезаписано.",
  "No se pudo abrir el mundo guardado del servidor. No se sobrescribió nada."
 ],
 "This world requires the latest Qubecraft client.": [
  "Для цього світу потрібна найновіша версія Qubecraft.",
  "Este mundo requiere la versión más reciente de Qubecraft."
 ],
 "Incompatible addons. ": [
  "Несумісні доповнення. ",
  "Complementos incompatibles. "
 ],
 "Version mismatch. Client: 1.5. Server: ": [
  "Несумісні версії. Клієнт: 1.5. Сервер: ",
  "Versiones incompatibles. Cliente: 1.5. Servidor: "
 ],
 "Enter the correct server key.": [
  "Введи правильний ключ сервера.",
  "Introduce la clave correcta del servidor."
 ],
 "That nickname is already used.": [
  "Цей нік уже зайнято.",
  "Ese apodo ya está en uso."
 ],
 "Room not found.": [
  "Кімнату не знайдено.",
  "Sala no encontrada."
 ],
 "The server does not support this world’s required addon list.": [
  "Сервер не підтримує список необхідних доповнень цього світу.",
  "El servidor no admite la lista de complementos necesarios de este mundo."
 ],
 "Restoring server world…": [
  "Відновлення світу сервера…",
  "Restaurando el mundo del servidor…"
 ],
 "Host disconnected. Waiting to reconnect…": [
  "Хост відключився. Очікуємо повторного підключення…",
  "El anfitrión se desconectó. Esperando la reconexión…"
 ],
 "Wait before sending another command.": [
  "Зачекай перед наступною командою.",
  "Espera antes de enviar otro comando."
 ],
 "This command could not be completed.": [
  "Не вдалося виконати команду.",
  "No se pudo ejecutar el comando."
 ],
 "Only the host can run this command.": [
  "Ця команда доступна лише хосту.",
  "Solo el anfitrión puede ejecutar este comando."
 ],
 "Existing worlds cannot remove or replace required addons. Duplicate or start another world instead.": [
  "У наявних світах не можна вилучати чи замінювати необхідні доповнення. Створи копію або новий світ.",
  "No se pueden quitar ni sustituir complementos necesarios de mundos existentes. Duplica el mundo o crea otro."
 ],
 "No data addons installed. Import a manifest below.": [
  "Доповнень даних не встановлено. Імпортуй маніфест нижче.",
  "No hay complementos de datos instalados. Importa un manifiesto abajo."
 ],
 "Data only: no scripts, URLs or executable mods.": [
  "Лише дані: без скриптів, URL-адрес та виконуваних модів.",
  "Solo datos: sin scripts, URL ni mods ejecutables."
 ],
 "Invalid command or unclosed quote.": [
  "Неправильна команда або незакриті лапки.",
  "Comando no válido o comillas sin cerrar."
 ],
 "Unknown command. Try /help.": [
  "Невідома команда. Спробуй /help.",
  "Comando desconocido. Prueba /help."
 ],
 "Commands are disabled for this world.": [
  "Команди вимкнено для цього світу.",
  "Los comandos están desactivados en este mundo."
 ],
 "Only the host can run that command.": [
  "Цю команду може виконати лише хост.",
  "Solo el anfitrión puede ejecutar ese comando."
 ],
 "Open a world first.": [
  "Спочатку відкрий світ.",
  "Abre primero un mundo."
 ],
 "Block updated.": [
  "Блок оновлено.",
  "Bloque actualizado."
 ],
 "Wait for the current fill to finish.": [
  "Дочекайся завершення поточної команди /fill.",
  "Espera a que termine el /fill actual."
 ],
 "Player not found.": [
  "Гравця не знайдено.",
  "Jugador no encontrado."
 ],
 "Set spawn in the Overworld.": [
  "Задай точку відродження у звичайному світі.",
  "Establece la aparición en el mundo principal."
 ],
 "That spawn is obstructed.": [
  "Точку відродження заблоковано.",
  "El punto de aparición está obstruido."
 ],
 "Command unavailable in this mode.": [
  "Команда недоступна в цьому режимі.",
  "Comando no disponible en este modo."
 ],
 "No matching player, or invalid selector.": [
  "Гравця не знайдено або селектор неправильний.",
  "No se encontró al jugador o el selector no es válido."
 ],
 "Player teleported.": [
  "Гравця телепортовано.",
  "Jugador teletransportado."
 ],
 "That destination is blocked.": [
  "Місце призначення заблоковано.",
  "El destino está bloqueado."
 ],
 "Only the room host can manage operators.": [
  "Лише хост кімнати може керувати операторами.",
  "Solo el anfitrión de la sala puede gestionar los operadores."
 ],
 "Enable cheats in the Multiplayer menu first.": [
  "Спочатку ввімкни чити в меню багатокористувацької гри.",
  "Activa primero los trucos en el menú Multijugador."
 ],
 "No unique online guest with that nickname.": [
  "Не знайдено однозначного гостя з таким ніком у мережі.",
  "No se encontró un único invitado en línea con ese apodo."
 ],
 "Only the host can broadcast.": [
  "Лише хост може використовувати /say.",
  "Solo el anfitrión puede usar /say."
 ],
 "Unavailable in this mode.": [
  "Недоступно в цьому режимі.",
  "No disponible en este modo."
 ],
 "Use creative mode to change dimension.": [
  "Для зміни виміру потрібен творчий режим.",
  "Usa el modo creativo para cambiar de dimensión."
 ],
 "Item frames cannot be teleported.": [
  "Рамки не можна телепортувати.",
  "Los marcos no se pueden teletransportar."
 ],
 "Choose one player or enter three valid coordinates.": [
  "Обери одного гравця або введи три правильні координати.",
  "Elige un jugador o introduce tres coordenadas válidas."
 ],
 "No matching entity in this dimension.": [
  "У цьому вимірі немає відповідної сутності.",
  "No hay entidades coincidentes en esta dimensión."
 ],
 "No safe space at the destination. Minecarts need a free rail.": [
  "У місці призначення немає безпечного простору. Вагонеткам потрібна вільна рейка.",
  "No hay espacio seguro en el destino. Las vagonetas necesitan un raíl libre."
 ]
};

const QC_DEBUG_TEXT={
 "Biome": [
  "Биом",
  "Біом",
  "Bioma"
 ],
 "Layer": [
  "Слой",
  "Шар",
  "Capa"
 ],
 "Seed": [
  "Сид",
  "Зерно",
  "Semilla"
 ],
 "Weather": [
  "Погода",
  "Погода",
  "Clima"
 ],
 "Time": [
  "Время",
  "Час",
  "Tiempo"
 ],
 "Gamerules changed": [
  "Изменённые правила игры",
  "Змінені правила гри",
  "Reglas modificadas"
 ],
 "None": [
  "Нет",
  "Немає",
  "Ninguno"
 ],
 "Mode": [
  "Режим",
  "Режим",
  "Modo"
 ],
 "Errors": [
  "Ошибки",
  "Помилки",
  "Errores"
 ],
 "Clear": [
  "Ясно",
  "Ясно",
  "Despejado"
 ],
 "Thunder snow": [
  "Снежная гроза",
  "Снігова гроза",
  "Tormenta de nieve con rayos"
 ],
 "Snow": [
  "Снег",
  "Сніг",
  "Nieve"
 ],
 "Thunder sandstorm": [
  "Песчаная гроза",
  "Піщана гроза",
  "Tormenta de arena con rayos"
 ],
 "Sandstorm": [
  "Песчаная буря",
  "Піщана буря",
  "Tormenta de arena"
 ],
 "Thunderstorm": [
  "Гроза",
  "Гроза",
  "Tormenta eléctrica"
 ],
 "Rain": [
  "Дождь",
  "Дощ",
  "Lluvia"
 ],
 "Plains": [
  "Равнины",
  "Рівнини",
  "Llanuras"
 ],
 "Jungle": [
  "Джунгли",
  "Джунглі",
  "Jungla"
 ],
 "Swamp": [
  "Болото",
  "Болото",
  "Pantano"
 ],
 "Winter": [
  "Заснеженные равнины",
  "Засніжені рівнини",
  "Llanuras nevadas"
 ],
 "Desert": [
  "Пустыня",
  "Пустеля",
  "Desierto"
 ],
 "Ocean": [
  "Океан",
  "Океан",
  "Océano"
 ],
 "Warm Ocean": [
  "Тёплый океан",
  "Теплий океан",
  "Océano cálido"
 ],
 "Taiga": [
  "Тайга",
  "Тайга",
  "Taiga"
 ],
 "Mountains": [
  "Горы",
  "Гори",
  "Montañas"
 ],
 "Nether Wastes": [
  "Пустоши Незера",
  "Пустки Незеру",
  "Páramos del Nether"
 ],
 "Soul Sand Valley": [
  "Долина песка душ",
  "Долина піску душ",
  "Valle de arena de almas"
 ],
 "Basalt Deltas": [
  "Базальтовые дельты",
  "Базальтові дельти",
  "Deltas de basalto"
 ],
 "Warped Forest": [
  "Искажённый лес",
  "Спотворений ліс",
  "Bosque distorsionado"
 ],
 "Crimson Forest": [
  "Багровый лес",
  "Багряний ліс",
  "Bosque carmesí"
 ],
 "Pearl Shoals": [
  "Перламутровые отмели",
  "Перламутрові мілини",
  "Bajíos perlados"
 ],
 "Crimson Isles": [
  "Багровые острова",
  "Багряні острови",
  "Islas carmesí"
 ],
 "Turquoise Groves": [
  "Бирюзовые рощи",
  "Бірюзові гаї",
  "Arboledas turquesa"
 ],
 "End Barrens": [
  "Пустоши Энда",
  "Пустки Енду",
  "Yermos del End"
 ],
 "Violet Groves": [
  "Фиолетовые рощи",
  "Фіолетові гаї",
  "Arboledas violetas"
 ]
};
function qcDebugText(key){return qc13Text(key,...(QC_DEBUG_TEXT[key]||[]))}
