document.getElementById('year').textContent = new Date().getFullYear();

const toggle = document.querySelector('.nav-toggle');
const headerInner = document.querySelector('.header-inner');

toggle.addEventListener('click', () => {
  const isOpen = headerInner.classList.toggle('nav-open');
  toggle.setAttribute('aria-expanded', String(isOpen));
});

document.querySelectorAll('.main-nav a').forEach(link => {
  link.addEventListener('click', () => {
    headerInner.classList.remove('nav-open');
    toggle.setAttribute('aria-expanded', 'false');
  });
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && headerInner.classList.contains('nav-open')) {
    headerInner.classList.remove('nav-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.focus();
  }
});
