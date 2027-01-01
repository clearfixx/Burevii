# CORE-11 · Інтерфейс для Codex

Усе — в об'єкті `survival` (`dist/survival.js`). Він доступний після завантаження гри. Нічого не малює.

## Правила

- Кожна команда повертає `{ok:true, …}` або `{ok:false, reason, message}`. `message` — готовий текст українською.
- Команда, що змінює героя, **сама зберігає гру**. Викликати `save()` не треба.
- Стан повертається копією: його можна змінювати без наслідків.
- Час іде за годинником гри. Відкрита панель зупиняє і перезарядку, і лікування.

## Стан

| Виклик | Що повертає |
| --- | --- |
| `getBeltState()` | усе про пояс, див. нижче |
| `getPotionTypes()` | чотири зілля: `id, name, heal, level, price, open, count` |
| `getPotionCooldown()` | `{left, total, ready}`, секунди |
| `getActivePotion()` | вибране зілля, `count` і `can` — чи можна пити зараз |
| `getLifestealStats()` | `{percent, sum, cap, sources}` |

```js
survival.getBeltState()
// {belt:{kind:'hunter', name:'Мисливський пояс', quality:2, level:12, wear:0, wears:false},   // або null
//  capacity:8, used:3, free:5, cells:['minor',null,'regular', …],
//  counts:{minor:1, regular:2, major:0, superior:0}, active:'regular',
//  cooldown:{left:1.4, total:5, ready:false}, healing:{potion:'regular', left:20, perSecond:16}}   // або null
survival.getLifestealStats()
// {percent:20, sum:24, cap:20, sources:[{kind:'item', slot:0, name, property, percent, whole},
//                                      {kind:'set', set:1, name:'Гнів Андилара', percent:5, whole:5}]}
```

`percent` джерела вже враховує знос, `whole` — ціла річ. `sum` може перевищити `cap`; діє `percent`.

## Команди

| Виклик | Можливі відмови |
| --- | --- |
| `selectPotion(type)` | `unknown` |
| `canUsePotion(type?)` | `unknown dead noBelt empty level cooldown healthy` |
| `usePotion(type?)` | ті самі |
| `discardPotion(cell)` | `cell empty storage` |
| `canWearBelt(item або null)` | `level beltSmall beltNotEmpty` |
| `getPotionPrice(type, quantity=1)` | `null` для невідомого |
| `quotePotions(type, quantity=1)` | нічого не змінює; `unknown dead far noBelt level range beltFull gold` |
| `buyPotion(type, quantity=1)` | ті самі та `storage` |
| `fillBelt(type)` | ті самі та `storage` |

- Без аргументу береться вибране зілля.
- `quotePotions` завжди додає `total`, `gold`, `free`, `affordable`: скільки пляшечок вистачить і місця, і грошей. `unknown` — виняток.
- Купівля — усе або нічого. Якщо на весь пояс бракує золота, `fillBelt` відмовляє з `gold`, а `affordable` підкаже кількість.
- **Пояс одягають і знімають звичайні `act()` і `take()`.** Відмову гра показує сама. `canWearBelt()` потрібен, щоб заздалегідь вимкнути кнопку.

## Події

```js
const off=survival.on('potionUsed', e=>{ … })   // off() знімає обробник
```

Кожна подія має `type` і `time` — секунди годинника гри. Помилка в обробнику гру не ламає.

| Подія | Поля |
| --- | --- |
| `potionUsed` | `potion, cell, x, y, left` |
| `potionHeal` | `potion, phase, amount, x, y`; `phase`: `instant` або `over`, друга — приблизно двічі на секунду |
| `potionAcquired` | `potion, count, source`; `source`: `loot`, `healer`, `workshop` |
| `potionDiscarded` | `potion, cell` |
| `potionSelected` | `potion` |
| `beltChanged` | увесь `getBeltState()` |
| `lifestealHeal` | `amount, damage, percent, enemy:{name,x,y}, hero:{x,y}, source:{blow,move,weapon}` |

- `amount` — справді додане здоров'я, `damage` — справді зняте. З повним здоров'ям події немає.
- `source.move`: `strike`, `cleave`, `whirl`. `source.blow` — номер удару; у «Вихорі» кожна ціль має свій.

## Предмет «пояс»

`{j:6, q:0…3, n:місткість, level, belt:'worn'|'hunter'|'warrior'|'warlord', wear?, protected?}`

- `s.eq[6]` — сьома комірка, `slots[6]` — «Пояс». `s.eq` тепер завжди довжини 7.
- Пояс продається й захищається як усі. **Не підсилюється й не зношується.** `getBeltState().belt.wears` — `false`, доки знос вимкнено: смужку міцності для пояса можна не малювати.

## Що треба намалювати або змінити

1. **Кнопка зілля в бою** з кількістю та перезарядкою. Без неї гравець не має чим лікуватися.
2. Комірки пояса, вибір типу, викидання.
3. Купівля в Рути.
4. **Зображення пояса.** Зараз він має вигляд меча: `gearArt` і `icon` беруть картинку за номером 6.
5. Комірка пояса на екрані героя: `equipmentBoard()` показує шість. Пояс видно лише в рюкзаку та в кузні.
6. У кузні пояс краще сховати: підсилити його не можна.

## Майстерня

`workshop.givePotions(type, count)` кладе зілля в пояс; `workshop.makeItem({belt:'hunter', level:12}, {to:'hero'})` робить пояс. `catalog()` має нові списки `belts` і `potions`.

## Статистика гри

Окремий об'єкт `statistics`: `get()`, `export()`, `resetSession()`. Опис — [STATISTICS](STATISTICS.md).
