const slider = new TvistV1('.tvist-v1', {
  perPage: 1,
  video: { pauseOnClick: false },
  holdToPause: { exclude: 'button' },
  arrows: true,
});

const video = slider.slides[0].querySelector('video');
const toggle = slider.slides[0].querySelector('.video-toggle');
function updateButton() {
  toggle.textContent = video.paused ? 'Воспроизвести видео' : 'Приостановить видео';
}

toggle.addEventListener('click', () => {
  if (video.paused) {
    slider.video.play();
  } else {
    slider.video.pause();
  }
});
video.addEventListener('play', updateButton);
video.addEventListener('pause', updateButton);
updateButton();
