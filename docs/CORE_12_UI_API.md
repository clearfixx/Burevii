# CORE-12B · Книга трофеїв: виклики для Codex

Усе — в об'єкті `hunting` (`dist/hunt.js`). Нічого не малює. Стан завжди копія.

## Боси

`hunting.getBosses()` — обидва, `hunting.getBoss('silver' | 'bell')` — один, невідомий — `null`.

```js
hunting.getBoss('silver')
// {id:'silver', name:'Сиволап', land:{id:'grove', name:'Глухий бір'}, home:[-2680,-2310],
//  storyWon:true, wins:3, level:27, firstLevel:12,
//  state:'waiting', available:false, respawn:{left:734.2, total:1200}, chance:.237,
//  things:[…], found:1, total:3}
```

| `state` | Значення | Що показати |
| --- | --- | --- |
| `story` | ще не здоланий | полювання закрите |
| `waiting` | відроджується | `respawn.left`, секунди **активної гри** |
| `near` | час минув, але герой надто близько або в підземеллі | «Бос повернеться, щойно ти відійдеш» |
| `alive` | чекає | `available:true` |

- `level` до сюжетної перемоги — рівень сюжетного боса, після — повторного.
- `chance` — шанс на наступну перемогу, частка від 0 до 1.
- `respawn.left` до сюжетної перемоги — `null`.
- Відлік стоїть у меню. Для таймера на екрані досить запиту раз на секунду.

## Речі

`things` або `hunting.getExclusive('bellvow')`:

```js
// {id:'bellvow', name:'Обітниця Дзвонаря', boss:'bell', slot:5, slotName:'Шолом',
//  found:true,     // знайдена хоч раз, навіть якщо продана
//  owned:false,    // є зараз на герої, у рюкзаку, скрині чи серед здобичі
//  traits:[{name:'Обітниця', stat:'vow', value:30, special:true, about:'Захист нижче 35% здоров’я'}, …]}
```

У `s.eq`, `s.bag` річ впізнається за `o.relic`.

## Події

```js
const off=hunting.on('bossReady', e=>{ … })   // off() знімає обробник
```

| Подія | Поля | Коли |
| --- | --- | --- |
| `bossReady` | `boss, name, level, x, y` | бос щойно з'явився |
| `bossSlain` | `boss, name, level, wins, first` | перемога; `first` — сюжетна |
| `exclusiveFound` | `boss, id, name, item, fresh, found, total` | випала власна річ; `fresh:false` — повтор |
| `enemyStunned` | `seconds, enemy:{name,x,y}` | «Останній передзвін» оглушив |
| `surgeStarted` | `percent, seconds, x, y` | «Вовчий крок» прискорив |

- Під час завантаження гри події `bossReady` немає: живого боса видно за `state`.
- `exclusiveFound` приходить до запису на диск; річ уже серед здобичі.
- Помилка в обробнику гру не ламає.

## Що треба намалювати

1. Книгу трофеїв і повідомлення про повернення боса та власну річ.
2. Шість зображень. **Зараз речі мають загальний малюнок своєї комірки.**
3. Знаки п'яти нових властивостей у `bonusMarks`: `beast surge stun lasting vow`. Зараз вони беруть найближчі наявні: щит, швидкість, силу криту, відновлення.
4. Оглушеного ворога: `u.stun>0`.

Картки речей уже показують назви й числа нових властивостей, файлів інтерфейсу я не змінював. Таблиця «Після заміни» порівнює лише звичайні показники.

## Для перевірки

У консолі тестового героя: `s.hunts.silver.left=1` — бос повернеться за секунду; `s.hunts.silver.misses=9` — шанс 50 %. Річ: `workshop.makeItem({unique:'lastpeal'})`.
