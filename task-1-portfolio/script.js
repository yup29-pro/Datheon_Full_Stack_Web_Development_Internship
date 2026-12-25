(function () {
  'use strict';

  /* --- Theme Toggle --- */
  var themeToggle = document.getElementById('theme-toggle');
  var themeLabel = document.getElementById('theme-label');

  function getTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
    var isDark = theme === 'dark';
    themeToggle.setAttribute('aria-pressed', String(isDark));
    themeLabel.textContent = isDark ? 'Light' : 'Dark';
  }

  applyTheme(getTheme());

  themeToggle.addEventListener('click', function () {
    applyTheme(getTheme() === 'dark' ? 'light' : 'dark');
  });

  /* --- Mobile Hamburger Menu --- */
  var menuToggle = document.getElementById('menu-toggle');
  var primaryNav = document.getElementById('primary-nav');
  var navLinks = primaryNav.querySelectorAll('a');

  function setMenuOpen(open) {
    primaryNav.classList.toggle('is-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
  }

  menuToggle.addEventListener('click', function () {
    var isOpen = primaryNav.classList.contains('is-open');
    setMenuOpen(!isOpen);
  });

  navLinks.forEach(function (link) {
    link.addEventListener('click', function () {
      setMenuOpen(false);
    });
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && primaryNav.classList.contains('is-open')) {
      setMenuOpen(false);
      menuToggle.focus();
    }
  });

  /* --- Project Modal --- */
  var projects = {
    'task-manager': {
      title: 'Task Manager',
      description: 'Add, edit, delete and filter tasks, with categories, due dates and saved data.',
      tech: 'HTML, CSS, JavaScript, localStorage',
      link: 'https://yr-task-manager.vercel.app/',
      linkLabel: 'Live demo'
    },
    'weather-forecast': {
      title: 'Weather Forecast',
      description: 'Search a city for current weather and a 5-day forecast.',
      tech: 'HTML, CSS, JavaScript, Open-Meteo API',
      link: 'https://yr-weather-app.vercel.app/',
      linkLabel: 'Live demo'
    },
    'ecommerce-store': {
      title: 'E-Commerce Store',
      description: 'Product search, category filters, shopping cart in rupees and demo checkout.',
      tech: 'HTML, CSS, JavaScript, FakeStoreAPI',
      link: 'https://yr-e-store.vercel.app',
      linkLabel: 'Live demo'
    },
    'stock-analysis': {
      title: 'Stock Analysis',
      description: 'A stock market trend analyzer that works with real-time market data.',
      tech: 'Python, yfinance, Pandas, Plotly',
      link: 'https://github.com/yup29-pro/Stock_Analysis',
      linkLabel: 'View on GitHub'
    }
  };

  var modal = document.getElementById('project-modal');
  var modalTitle = document.getElementById('modal-title');
  var modalDescription = document.getElementById('modal-description');
  var modalMeta = document.getElementById('modal-meta');
  var modalTech = document.getElementById('modal-tech');
  var modalRepo = document.getElementById('modal-repo');
  var modalClose = document.getElementById('modal-close');
  var detailButtons = document.querySelectorAll('.project-details-btn');
  var lastFocusedElement = null;

  function getFocusableElements(container) {
    return Array.prototype.slice.call(
      container.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')
    );
  }

  function openModal(projectKey, trigger) {
    var data = projects[projectKey];
    if (!data) return;

    lastFocusedElement = trigger;
    modalTitle.textContent = data.title;
    modalDescription.textContent = data.description;
    if (data.tech) {
      modalTech.textContent = data.tech;
      modalMeta.hidden = false;
    } else {
      modalTech.textContent = '';
      modalMeta.hidden = true;
    }
    modalRepo.href = data.link;
    modalRepo.textContent = data.linkLabel;

    modal.hidden = false;
    modalClose.focus();
  }

  function closeModal() {
    if (modal.hidden) return;
    modal.hidden = true;
    if (lastFocusedElement) {
      lastFocusedElement.focus();
      lastFocusedElement = null;
    }
  }

  detailButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      openModal(btn.getAttribute('data-project'), btn);
    });
  });

  modalClose.addEventListener('click', closeModal);

  modal.addEventListener('click', function (event) {
    if (event.target === modal) {
      closeModal();
    }
  });

  document.addEventListener('keydown', function (event) {
    if (modal.hidden) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      closeModal();
      return;
    }

    if (event.key === 'Tab') {
      var focusable = getFocusableElements(modal);
      if (focusable.length === 0) return;

      var first = focusable[0];
      var last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
})();
