# Со Swiper на Tvist

Пример использует Swiper 12 с DOM API. В проекте на Swiper Element, React или Vue сначала найди, где обёртка формирует DOM и управляет жизненным циклом.

| Swiper | Tvist | Что сверить |
| --- | --- | --- |
| `.swiper > .swiper-wrapper > .swiper-slide` | `.tvist-v1 > .tvist-v1__track > .tvist-v1__container > .tvist-v1__slide` | Добавить трек вокруг бывшего wrapper. Перенести стили `.swiper-slide-active` на `.tvist-v1__slide--active`. |
| Числовые `slidesPerView`, `spaceBetween`, `slidesPerGroup` | `perPage`, `gap`, `slidesPerGroup` | Прямая замена для целого числа карточек и отступа в пикселях. Для `slidesPerView: 'auto'` сверить сценарий с `autoWidth`. |
| `breakpoints` по минимальной ширине | Базовые значения для широкого экрана и `breakpoints` по максимальной ширине | Перенести итоговый layout каждого диапазона. Для `breakpointsBase: 'container'` проверить ширину контейнера. |
| `navigation.prevEl/nextEl`, `pagination.el` | `arrows.prev/next`, `pagination.container` | Передать существующие элементы. Для кликабельных точек указать `clickable: true`. |
| `slideNext()`, `slidePrev()`, `update()`, `destroy()` | `next()`, `prev()`, `update()`, `destroy()` | При переносе вызовов с аргументами сверить сигнатуры. |
| `slideTo(index)`, `slideToLoop(index)` | `scrollTo(index)` | Проверить переход к нужной карточке в используемом режиме loop. Для мгновенного перехода у Tvist второй аргумент `true`. |
| `slideChangeTransitionEnd`, `realIndex` | `slideChangeEnd`, `realIndex` | Swiper передаёт экземпляр, Tvist передаёт логический индекс с нуля. |
| `virtual` и разметка, которую создаёт Swiper Element | Отдельная реализация | Если приложению нужна виртуализация, спроектировать её отдельно. В примере приложение само выводит все слайды. |

## До

```html
<section id="gallery" class="swiper" aria-label="Галерея">
  <div class="swiper-wrapper">
    <div class="swiper-slide">Фото 1</div>
    <div class="swiper-slide">Фото 2</div>
    <div class="swiper-slide">Фото 3</div>
    <div class="swiper-slide">Фото 4</div>
    <div class="swiper-slide">Фото 5</div>
    <div class="swiper-slide">Фото 6</div>
  </div>
  <button type="button" class="js-prev" aria-label="Предыдущий слайд">←</button>
  <button type="button" class="js-next" aria-label="Следующий слайд">→</button>
  <div class="js-pagination"></div>
  <output class="js-position"></output>
</section>
```

```js
import Swiper from 'swiper';
import { Navigation, Pagination } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';

const root = document.querySelector('#gallery');
const slider = new Swiper(root, {
  modules: [Navigation, Pagination],
  loop: true,
  slidesPerView: 1,
  spaceBetween: 8,
  breakpoints: {
    768: { slidesPerView: 3, spaceBetween: 16 },
  },
  navigation: {
    prevEl: root.querySelector('.js-prev'),
    nextEl: root.querySelector('.js-next'),
  },
  pagination: { el: root.querySelector('.js-pagination'), clickable: true },
});

const position = root.querySelector('.js-position');
function renderPosition(swiper) {
  position.textContent = String(swiper.realIndex + 1);
}

renderPosition(slider);
slider.on('slideChangeTransitionEnd', renderPosition);
```

## После

Используй HTML и npm-код из [быстрого старта](../SKILL.md). Добавь `loop: true` в опции Tvist. Элементы управления и счётчик сохраняются. Удали импорты Swiper и его модулей из этого компонента.

| Ширина окна | Swiper | Tvist |
| --- | --- | --- |
| 767 px | 1 слайд, 8 px | 1 слайд, 8 px |
| 768 px | 3 слайда, 16 px | 3 слайда, 16 px |
| 769 px | 3 слайда, 16 px | 3 слайда, 16 px |

Значения показаны для целых CSS-пикселей. `min-width: 768px` и `max-width: 767px` дают разные результаты между 767 и 768 px. Если точная граница существенна, воспроизведи исходный `matchMedia('(min-width: 768px)')` и обновляй пару `perPage` и `gap` через `updateOptions()` при изменении результата запроса.

Инициализируй счётчик через `realIndex`. В `slideChangeEnd` используй индекс из аргумента. После последней карточки счётчик снова покажет 1, даже если DOM-порядок слайдов изменился.

[Swiper API](https://swiperjs.com/swiper-api)
