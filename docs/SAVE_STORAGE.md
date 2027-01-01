# Сховище героїв

Єдиний файл, який знає, **де** лежать герої, — `dist/storage.js`. Гра, головне меню й Майстерня звертаються лише до нього; `tests/storage.cjs` не пропустить прямого `localStorage` в іншому файлі. Виняток — полиця білдів у `laboratory.js`: це засіб розробника, героїв там немає.

## Полиця

Полиця зберігає тексти під іменами:

```js
get(key) → text | null    set(key, text)    remove(key)    keys()    flush() → Promise
```

Обіцянка кожної полиці: дії виконуються **по черзі, кожна цілком**. Після аварії на диску лежить початок цієї черги, а не випадкова суміш. На цьому тримається формат збереження.

| Полиця | Де | Стан |
| --- | --- | --- |
| `browserShelf` | `localStorage` | працює в грі |
| `remembered(indexed())` | IndexedDB | `tools/saves/shelves.cjs`, у грі не ввімкнено |
| `remembered(filed(files))` | файли: Capacitor Filesystem, Electron, Node | там само, у грі не ввімкнено |

IndexedDB і файли відповідають із затримкою, а гра читає й пише одразу. Тому перед ними стоїть пам'ять: читання — з неї, запис іде далі в тому самому порядку. Невдалий запис не губиться: його повторює наступний або `flush()`.

Щоб увімкнути іншу полицю, її треба створити **до** завантаження `storage.js`:

```js
globalThis.bureviiShelf = await remembered(filed(capacitorFiles))
```

Файловий драйвер пише поруч і лише тоді дає файлові справжнє ім'я, тож обірваний файл ніколи не потрапляє до гри.

## Місця героїв

```js
const places = heroStorage()          // 'bur.lab' для тестових копій
places.read(n)                        // {state, hero}
places.session(n, text).save(hero)    // null або причина: 'elsewhere', 'storage'
places.readCopy(n) · places.vacant(n) · places.create(n, hero) · places.marks(n) · places.remove(n)
```

`n` — від 1 до 6 або `legacy`. Сесія пам'ятає текст, який прочитала чи записала, і не перезаписує нічого іншого: це захист від другої вкладки.
