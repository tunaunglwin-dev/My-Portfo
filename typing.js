(() => {
  const typing = document.querySelector('.typing-text');
  const lines = [
    'Computer Science Student',
    'Web & Mobile Developer',
    'Machine Learning & Computer Vision',
  ];

  let line = 0;
  let length = 0;
  let deleting = false;

  function tick() {
    const text = lines[line];
    length += deleting ? -1 : 1;
    typing.textContent = text.slice(0, length);

    if (length === 0) {
      line = (line + 1) % lines.length;
      deleting = false;
      setTimeout(tick, 220);
    } else if (!deleting && length === text.length) {
      deleting = true;
      setTimeout(tick, 1500);
    } else {
      setTimeout(tick, deleting ? 26 : 48);
    }
  }

  typing.classList.add('is-typing');
  tick();
})();
