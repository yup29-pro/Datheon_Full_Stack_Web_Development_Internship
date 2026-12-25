(function () {
  'use strict';

  const STORAGE_KEY = 'task_manager_tasks';
  const THEME_KEY = 'task_manager_theme';

  let tasks = [];
  let statusFilter = 'all';
  let categoryFilter = 'all';
  let searchQuery = '';
  let editingTaskId = null;
  let pendingDeleteId = null;
  let lastFocusedBeforeModal = null;

  /* --- Theme --- */
  const themeToggle = document.getElementById('theme-toggle');
  const themeLabel = document.getElementById('theme-label');

  function getTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
    const isDark = theme === 'dark';
    themeToggle.setAttribute('aria-pressed', String(isDark));
    themeLabel.textContent = isDark ? 'Light' : 'Dark';
  }

  applyTheme(getTheme());

  themeToggle.addEventListener('click', () => {
    applyTheme(getTheme() === 'dark' ? 'light' : 'dark');
  });

  /* --- LocalStorage Persistence --- */
  function saveToLocalStorage() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }

  function loadFromLocalStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (item) =>
          item &&
          typeof item.id === 'string' &&
          typeof item.title === 'string' &&
          item.title.trim() !== '' &&
          ['Work', 'Personal', 'Study'].includes(item.category) &&
          typeof item.completed === 'boolean'
      );
    } catch {
      return [];
    }
  }

  /* --- Date Helpers --- */
  function getLocalToday() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function isOverdue(task) {
    if (task.completed || !task.dueDate) return false;
    return task.dueDate < getLocalToday();
  }

  /* --- DOM Elements --- */
  const taskForm = document.getElementById('task-form');
  const titleInput = document.getElementById('task-title');
  const categoryInput = document.getElementById('task-category');
  const dueInput = document.getElementById('task-due');
  const formError = document.getElementById('form-error');

  const countTotal = document.getElementById('count-total');
  const countActive = document.getElementById('count-active');
  const countCompleted = document.getElementById('count-completed');

  const filterButtons = document.querySelectorAll('.filter-btn');
  const categoryFilterSelect = document.getElementById('category-filter');
  const searchInput = document.getElementById('search-input');

  const taskList = document.getElementById('task-list');
  const emptyState = document.getElementById('empty-state');
  const emptyMessage = document.getElementById('empty-message');

  const deleteModal = document.getElementById('delete-modal');
  const deleteModalText = document.getElementById('delete-modal-text');
  const cancelDeleteBtn = document.getElementById('cancel-delete');
  const confirmDeleteBtn = document.getElementById('confirm-delete');

  /* --- Rendering --- */
  function updateCounts() {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.completed).length;
    const active = total - completed;

    countTotal.textContent = String(total);
    countActive.textContent = String(active);
    countCompleted.textContent = String(completed);
  }

  function getFilteredTasks() {
    const query = searchQuery.trim().toLowerCase();
    return tasks.filter((task) => {
      if (statusFilter === 'active' && task.completed) return false;
      if (statusFilter === 'completed' && !task.completed) return false;
      if (categoryFilter !== 'all' && task.category !== categoryFilter) return false;
      if (query && !task.title.toLowerCase().includes(query)) return false;
      return true;
    });
  }

  function renderEmptyState(filteredCount) {
    if (filteredCount > 0) {
      emptyState.hidden = true;
      return;
    }

    emptyState.hidden = false;
    if (tasks.length === 0) {
      emptyMessage.textContent = 'No tasks yet. Add your first task above to get started.';
    } else if (searchQuery.trim() !== '' || categoryFilter !== 'all' || statusFilter !== 'all') {
      emptyMessage.textContent = 'No tasks match your current filters.';
    } else {
      emptyMessage.textContent = 'No tasks to display.';
    }
  }

  function createTaskElement(task) {
    const li = document.createElement('li');
    li.className = 'task-item';
    if (task.completed) li.classList.add('is-completed');
    const overdue = isOverdue(task);
    if (overdue) li.classList.add('is-overdue');

    if (editingTaskId === task.id) {
      const form = document.createElement('form');
      form.className = 'edit-form';

      const editTitle = document.createElement('input');
      editTitle.type = 'text';
      editTitle.value = task.title;
      editTitle.setAttribute('aria-label', 'Edit task title');
      editTitle.required = true;

      const editCategory = document.createElement('select');
      editCategory.setAttribute('aria-label', 'Edit task category');
      ['Work', 'Personal', 'Study'].forEach((cat) => {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat;
        if (task.category === cat) opt.selected = true;
        editCategory.appendChild(opt);
      });

      const editDue = document.createElement('input');
      editDue.type = 'date';
      editDue.value = task.dueDate || '';
      editDue.setAttribute('aria-label', 'Edit due date');

      const actions = document.createElement('div');
      actions.className = 'edit-actions';

      const saveBtn = document.createElement('button');
      saveBtn.type = 'submit';
      saveBtn.className = 'btn btn-primary btn-sm';
      saveBtn.textContent = 'Save';

      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'btn btn-secondary btn-sm';
      cancelBtn.textContent = 'Cancel';
      cancelBtn.addEventListener('click', () => {
        editingTaskId = null;
        render();
      });

      actions.append(saveBtn, cancelBtn);
      form.append(editTitle, editCategory, editDue, actions);

      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const trimmed = editTitle.value.trim();
        if (!trimmed) {
          editTitle.focus();
          return;
        }
        task.title = trimmed;
        task.category = editCategory.value;
        task.dueDate = editDue.value || '';
        editingTaskId = null;
        saveToLocalStorage();
        render();
      });

      li.appendChild(form);
      return li;
    }

    const main = document.createElement('div');
    main.className = 'task-main';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.completed;
    checkbox.setAttribute('aria-label', `Mark "${task.title}" as ${task.completed ? 'active' : 'completed'}`);
    checkbox.addEventListener('change', () => {
      task.completed = checkbox.checked;
      saveToLocalStorage();
      render();
    });

    const content = document.createElement('div');
    content.className = 'task-content';

    const titleEl = document.createElement('p');
    titleEl.className = 'task-title';
    titleEl.textContent = task.title;

    const meta = document.createElement('div');
    meta.className = 'task-meta';

    const catBadge = document.createElement('span');
    catBadge.className = 'badge';
    catBadge.textContent = task.category;
    meta.appendChild(catBadge);

    if (task.dueDate) {
      const dueSpan = document.createElement('span');
      dueSpan.className = 'badge';
      dueSpan.textContent = `Due ${task.dueDate}`;
      meta.appendChild(dueSpan);
    }

    if (overdue) {
      const overdueBadge = document.createElement('span');
      overdueBadge.className = 'badge overdue-badge';
      overdueBadge.textContent = 'Overdue';
      meta.appendChild(overdueBadge);
    }

    content.append(titleEl, meta);
    main.append(checkbox, content);

    const actions = document.createElement('div');
    actions.className = 'task-actions';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn btn-secondary btn-sm';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => {
      editingTaskId = task.id;
      render();
    });

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn btn-secondary btn-sm';
    deleteBtn.textContent = 'Delete';
    deleteBtn.addEventListener('click', () => {
      openDeleteModal(task, deleteBtn);
    });

    actions.append(editBtn, deleteBtn);
    li.append(main, actions);
    return li;
  }

  function render() {
    updateCounts();
    const filtered = getFilteredTasks();
    taskList.textContent = '';

    filtered.forEach((task) => {
      taskList.appendChild(createTaskElement(task));
    });

    renderEmptyState(filtered.length);
  }

  /* --- Add Task --- */
  taskForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const title = titleInput.value.trim();

    if (!title) {
      formError.textContent = 'Please enter a task title.';
      formError.hidden = false;
      titleInput.focus();
      return;
    }

    formError.hidden = true;
    formError.textContent = '';

    const newTask = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title,
      category: categoryInput.value,
      dueDate: dueInput.value || '',
      completed: false
    };

    tasks.unshift(newTask);
    saveToLocalStorage();
    taskForm.reset();
    render();
    titleInput.focus();
  });

  titleInput.addEventListener('input', () => {
    if (!formError.hidden && titleInput.value.trim()) {
      formError.hidden = true;
      formError.textContent = '';
    }
  });

  /* --- Filters & Search --- */
  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      statusFilter = btn.getAttribute('data-filter');
      filterButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
      render();
    });
  });

  categoryFilterSelect.addEventListener('change', () => {
    categoryFilter = categoryFilterSelect.value;
    render();
  });

  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value;
    render();
  });

  /* --- Delete Confirmation Modal --- */
  function openDeleteModal(task, trigger) {
    pendingDeleteId = task.id;
    lastFocusedBeforeModal = trigger;
    deleteModalText.textContent = `Are you sure you want to delete "${task.title}"?`;
    deleteModal.hidden = false;
    cancelDeleteBtn.focus();
  }

  function closeDeleteModal() {
    if (deleteModal.hidden) return;
    deleteModal.hidden = true;
    pendingDeleteId = null;
    if (lastFocusedBeforeModal) {
      lastFocusedBeforeModal.focus();
      lastFocusedBeforeModal = null;
    }
  }

  cancelDeleteBtn.addEventListener('click', closeDeleteModal);

  confirmDeleteBtn.addEventListener('click', () => {
    if (pendingDeleteId) {
      tasks = tasks.filter((t) => t.id !== pendingDeleteId);
      saveToLocalStorage();
      render();
    }
    closeDeleteModal();
  });

  deleteModal.addEventListener('click', (event) => {
    if (event.target === deleteModal) {
      closeDeleteModal();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (!deleteModal.hidden && event.key === 'Escape') {
      closeDeleteModal();
    }
  });

  /* --- Init --- */
  tasks = loadFromLocalStorage();
  render();
})();
