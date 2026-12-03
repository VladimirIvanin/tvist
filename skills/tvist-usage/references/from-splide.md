# Со Splide на Tvist

Пример использует Splide 4 с DOM API. Для проекта на Splide 2 или 3 проверь используемые аргументы, события и расширения по версии, указанной в lock-файле или URL скрипта.

| Splide | Tvist | Что сверить |
| --- | --- | --- |
| `.splide > .splide__track > .splide__list > .splide__slide` | `.tvist-v1 > .tvist-v1__track > .tvist-v1__container > .tvist-v1__slide` | Сохранить прямую вложенность. Перенести стили `.splide__slide.is-active` на `.tvist-v1__slide--active`. |
| `new Splide(root, options).mount()` | `new Tvist(root, options)` | Tvist инициализируется в конструкторе. Для начального отображения счётчика прочитать `realIndex` сразу после создания. |
| `perPage`, числовой `gap`, `perMove` | `perPage`, `gap`, `slidesPerGroup` | Числовые значения перенести и сверить последний переход, особенно при неполной группе. |
| `type: 'loop'`, `type: 'fade'` | `loop: true`, `effect: 'fade'` | Сверить поддержку нужных сочетаний опций и порядок слайдов. |
| `go('>')`, `go('<')`, `go(index)` | `next()`, `prev()`, `scrollTo(index)` | Проверить групповые переходы и поведение на краях. |
| `refresh()`, присваивание `options`, `destroy()` | `update()`, `updateOptions(partialOptions)`, `destroy()` | Отдельно проверить сценарии, где Splide повторно монтировался после смены брейкпоинта. |
| `move`, `moved` | `slideChangeStart`, `slideChangeEnd` | Первый аргумент — новый логический индекс. Если обработчик использовал предыдущий индекс, сохрани его в собственном состоянии. |
| `arrows:updated` | Управление через `arrows` и события `lock`/`unlock` | Проверь, какую задачу решал обработчик. Недоступность одного направления на краю и блокировка всей карусели — разные состояния. |
| Стороннее расширение в `mount({...})` | Проверить встроенные возможности Tvist | Если нужного поведения нет, потребуется отдельная реализация. |

## До

Если в старой разметке между корнем и треком есть дополнительная обёртка, например `.splide__slider`, при переносе вынеси её вокруг корня или перенеси её пользовательские стили на существующий элемент Tvist. Между `.tvist-v1` и `.tvist-v1__track` должен остаться прямой переход.

```html
<section id="gallery" class="splide" aria-label="Галерея">
  <div class="splide__track">
    <ul class="splide__list">
      <li class="splide__slide">Фото 1</li>
      <li class="splide__slide">Фото 2</li>
      <li class="splide__slide">Фото 3</li>
      <li class="splide__slide">Фото 4</li>
      <li class="splide__slide">Фото 5</li>
      <li class="splide__slide">Фото 6</li>
    </ul>
  </div>
  <div class="splide__arrows">
    <button type="button" class="splide__arrow splide__arrow--prev js-prev" aria-label="Предыдущий слайд">←</button>
    <button type="button" class="splide__arrow splide__arrow--next js-next" aria-label="Следующий слайд">→</button>
  </div>
  <ul class="splide__pagination js-pagination"></ul>
  <output class="js-position"></output>
</section>
```

```js
import Splide from '@splidejs/splide';
import '@splidejs/splide/css/core';

const root = document.querySelector('#gallery');
const slider = new Splide(root, {
  type: 'loop',
  perPage: 3,
  perMove: 1,
  gap: 16,
  mediaQuery: 'max',
  breakpoints: {
    767: { perPage: 1, gap: 8 },
  },
});

const position = root.querySelector('.js-position');
function renderPosition(index) {
  position.textContent = String(index + 1);
}

slider.on('mounted', () => renderPosition(slider.index));
slider.on('moved', renderPosition);
slider.mount();
```

## После

Используй HTML и npm-код из [быстрого старта](../SKILL.md). Добавь `loop: true` и `slidesPerGroup: 1` в опции. Сохрани пользовательские классы и подписи кнопок, а также правила их оформления. Если старый код слушал клики на этих же кнопках для навигации, удали его вместе с инициализацией Splide.

Инициализация счётчика теперь идёт сразу после конструктора. Перенеси действия, которые выполнялись при начале движения, с `move` на `slideChangeStart`. Сам счётчик обновляй по `slideChangeEnd`, как в примере. При включённом loop значение должно вернуться к 1 после последней карточки.

При `mediaQuery: 'max'` оба примера показывают одну карточку до 767 px включительно и три карточки начиная с 768 px. При `mediaQuery: 'min'` переведи диапазоны по правилу из [миграции со Swiper](from-swiper.md). Если Splide использует `destroy: true` до 1024 px при `mediaQuery: 'max'`, аналогичное отключение в Tvist задаётся через `breakpoints: { 1024: { enabled: false } }`. Проверь раскладку в отключённом состоянии и повторное включение при расширении окна.

[Опции Splide](https://splidejs.com/guides/options/) · [События Splide](https://splidejs.com/guides/events/)
