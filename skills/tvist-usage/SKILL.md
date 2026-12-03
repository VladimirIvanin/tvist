---
name: tvist-usage
description: Подключает и настраивает слайдер Tvist в веб-проектах через npm или браузерную сборку. Используй для задач с разметкой, адаптивностью, стрелками, пагинацией и событиями Tvist, а также для переноса каруселей со Swiper и Splide.
---

# Использование Tvist

## Возможности Tvist

В npm-пакете и браузерной сборке встроенные модули подключаются через опции экземпляра. Выбирай настройки под задачу.

| Задача | Что использовать |
| --- | --- |
| Разместить карточки в кадре | `perPage` задаёт число видимых слайдов, `gap` — интервал, `peek` показывает край соседней карточки, `center` центрирует активную. Для размеров по содержимому есть `autoWidth` и `autoHeight`, для фиксированных — `fixedWidth` и `fixedHeight`. |
| Изменить раскладку | `direction: 'vertical'` переключает ось прокрутки. `grid` размещает карточки в несколько рядов и колонок. `breakpoints` меняет настройки по ширине окна или контейнера. |
| Настроить ручное управление | `drag` поддерживает мышь и касания. `drag: 'free'` включает прокрутку по инерции, `freeSnap` добавляет доводку к слайду. Для колеса мыши есть `wheel`, для полосы прокрутки — `scrollbar`. |
| Добавить навигацию | `arrows` включает стрелки, `slidesPerGroup` задаёт шаг. У `pagination` есть точки (`bullets`), счётчик (`fraction`), полоса (`progress`) и собственная разметка (`custom`). |
| Выбрать движение и переход | `loop` зацикливает ленту, `rewind` возвращает к началу при шаге за последний слайд. `autoplay` переключает слайды по таймеру, `marquee` движет ленту непрерывно. Доступны эффекты `slide`, `fade` и `cube`. |
| Связать несколько слайдеров | Для галереи передай экземпляр миниатюр в `thumbs.slider`. Для синхронного перелистывания двух экземпляров используй `slider.sync(other)`. Вложенные слайдеры подходят для групп историй. |
| Управлять медиа и загрузкой | `lazy` откладывает загрузку изображений, `nativeLazyAdjacent` управляет загрузкой соседних слайдов с нативным lazy loading. `video` управляет HTML-видео и поддерживает встраивания YouTube и Vimeo. `visibility` отслеживает видимость слайдера. |
| Собрать истории с прогрессом | Событие `autoplayProgress` передаёт индекс и долю заполнения сегмента. `autoplay.waitForVideo` позволяет дождаться конца HTML-видео. `holdToPause: true` включает паузу на время удержания, `video.pauseOnHold` определяет, приостанавливать ли ролик. С версии 1.22.0 порог по умолчанию — 400 мс, а `video.pauseOnClick` отдельно включает переключение паузы коротким кликом по кадру без нативных `controls`. |
| Обновить интерфейс из приложения | `next()`, `prev()` и `scrollTo()` переключают слайды. `realIndex` даёт логический индекс при зацикливании. Для оформления активного и видимых слайдов есть классы `.tvist-v1__slide--active` и `.tvist-v1__slide--visible`. |

Полные параметры, события и работающие конфигурации смотри в [справочнике API](https://vladimirivanin.github.io/tvist/api/index.html) и [каталоге примеров](https://vladimirivanin.github.io/tvist/examples-list.html).

## Быстрый старт

Сохраняй прямую вложенность `root → track → container → slide`. Стрелки, пагинацию и счётчик можно разместить рядом с треком. Передавай элементы управления из корня конкретного экземпляра, чтобы несколько слайдеров на странице работали независимо.

```html
<style>
  #gallery .tvist-v1__pagination {
    position: static;
    transform: none;
    margin-block: 0.5rem;
    --tvist-v1-bullet-active-color: #222;
  }
</style>
<section id="gallery" class="tvist-v1" aria-label="Галерея">
  <div class="tvist-v1__track">
    <div class="tvist-v1__container">
      <div class="tvist-v1__slide">Фото 1</div>
      <div class="tvist-v1__slide">Фото 2</div>
      <div class="tvist-v1__slide">Фото 3</div>
      <div class="tvist-v1__slide">Фото 4</div>
      <div class="tvist-v1__slide">Фото 5</div>
      <div class="tvist-v1__slide">Фото 6</div>
    </div>
  </div>
  <button type="button" class="js-prev" aria-label="Предыдущий слайд">←</button>
  <button type="button" class="js-next" aria-label="Следующий слайд">→</button>
  <div class="tvist-v1__pagination js-pagination"></div>
  <output class="js-position"></output>
</section>
```

В проекте со сборщиком установи `npm install tvist` и выполни этот модуль после появления разметки в DOM.

```js
import Tvist from 'tvist';
import 'tvist/dist/tvist.css';

const root = document.querySelector('#gallery');
const slider = new Tvist(root, {
  perPage: 3,
  gap: 16,
  breakpoints: {
    767: { perPage: 1, gap: 8 },
  },
  arrows: {
    prev: root.querySelector('.js-prev'),
    next: root.querySelector('.js-next'),
  },
  pagination: {
    container: root.querySelector('.js-pagination'),
    clickable: true,
  },
});

const position = root.querySelector('.js-position');
function renderPosition(index) {
  position.textContent = String(index + 1);
}

renderPosition(slider.realIndex);
slider.on('slideChangeEnd', renderPosition);
```

В браузере без сборщика добавь CSS и JS одной версии. Ниже пример для Tvist 1.21.7. Скопируй тело npm-примера после импортов в обработчик `DOMContentLoaded` и замени `new Tvist(...)` на `new TvistV1(...)`.

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/tvist@1.21.7/browser-build/tvist.css">
<script defer src="https://cdn.jsdelivr.net/npm/tvist@1.21.7/browser-build/tvist.min.js"></script>
```

По умолчанию брейкпоинты Tvist используют ширину окна и условие `max-width`. В этом примере при 767 px виден один слайд, при 768 px — три. Если настройки зависят от ширины контейнера, используй `breakpointsBase: 'container'`.

При изменении настроек вызови, например, `slider.updateOptions({ gap: 20 })`. При удалении компонента вызови `slider.destroy()`. Во фреймворке привяжи создание и уничтожение к жизненному циклу DOM-элемента.

Сверяй новые или редко используемые опции с типами установленной версии. Дополнительные сценарии есть в [документации Tvist](https://vladimirivanin.github.io/tvist/).

## Переезд с других слайдеров

1. Определи версию исходной библиотеки по lock-файлу, URL скрипта или поставляемому файлу. Найди расширения, настройки, селекторы состояний, обработчики и внешний код, который управляет слайдером или читает индекс.
2. Перенеси разметку и стили, затем опции и вызовы API. Сохрани пользовательские элементы управления и проверь, что у каждой стрелки один обработчик навигации. Сверяй момент вызова и аргументы каждого переносимого события.
3. Проверь исходное состояние, управление и ширины по обе стороны каждого брейкпоинта и на его границе. Для loop проверь переход через край и логический индекс. Удали зависимости и CSS старого плагина после проверки, что их больше нигде не используют.

- [Со Swiper](references/from-swiper.md) — обёртка, брейкпоинты от минимальной ширины, модули, индекс в loop.
- [Со Splide](references/from-splide.md) — вложенность трека, `mount()`, `mediaQuery`, события и пользовательские стрелки.
