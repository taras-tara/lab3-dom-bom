'use strict';

/* ============ Завдання 1. Список задач ============ */
(() => {
  const form = document.getElementById('todo-form');
  const input = document.getElementById('todo-input');
  const list = document.getElementById('todo-list');
  const filters = document.getElementById('todo-filters');
  const counter = document.getElementById('todo-counter');
  const STORAGE_KEY = 'lab3_todos';

  let todos = [];
  let filter = 'all';
  let nextId = 1;

  try { todos = JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; } catch { todos = []; }
  if (!Array.isArray(todos) || todos.length === 0) {
    todos = [
      { id: 1, text: 'Вивчити DOM Node Tree', done: true },
      { id: 2, text: 'Порівняти DocumentFragment та пряму вставку', done: false },
      { id: 3, text: '<img src=x onerror=alert(1)> — XSS-тест (відображається як текст)', done: false },
    ];
  }
  nextId = Math.max(0, ...todos.map(t => t.id)) + 1;

  const save = () => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(todos)); } catch { /* ignore */ } };

  function createItem(todo) {
    const li = document.createElement('li');
    li.dataset.id = todo.id;
    li.classList.toggle('done', todo.done);

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = todo.done;
    checkbox.setAttribute('aria-label', 'Статус виконання');

    const span = document.createElement('span');
    span.textContent = todo.text;            // безпечно проти XSS

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'del';
    del.textContent = '✕';
    del.setAttribute('aria-label', 'Видалити задачу');

    li.append(checkbox, span, del);
    return li;
  }

  function render() {
    const visible = todos.filter(t => filter === 'all' || (filter === 'done' ? t.done : !t.done));
    const frag = document.createDocumentFragment();
    visible.forEach(t => frag.append(createItem(t)));
    list.replaceChildren(frag);
    const left = todos.filter(t => !t.done).length;
    counter.textContent = `Усього: ${todos.length} · Активних: ${left} · Виконаних: ${todos.length - left}`;
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    todos.push({ id: nextId++, text, done: false });
    input.value = '';
    save(); render();
  });

  list.addEventListener('click', e => {
    const li = e.target.closest('li');
    if (!li) return;
    const id = Number(li.dataset.id);
    if (e.target.closest('.del')) {
      todos = todos.filter(t => t.id !== id);
      save(); render();
    }
  });

  list.addEventListener('change', e => {
    if (e.target.type !== 'checkbox') return;
    const id = Number(e.target.closest('li').dataset.id);
    const todo = todos.find(t => t.id === id);
    if (todo) { todo.done = e.target.checked; save(); render(); }
  });

  filters.addEventListener('click', e => {
    const btn = e.target.closest('button[data-filter]');
    if (!btn) return;
    filter = btn.dataset.filter;
    filters.querySelectorAll('button').forEach(b => b.classList.toggle('active', b === btn));
    render();
  });

  render();
})();

/* ============ Завдання 2. Бенчмарк DocumentFragment ============ */
(() => {
  const N = 2000;
  const table = document.getElementById('bench-table');
  const tbody = table.tBodies[0];
  const log = document.getElementById('bench-log');
  const forceChk = document.getElementById('force-reflow');
  const resTable = document.getElementById('bench-result');
  const resBody = resTable.tBodies[0];

  const makeRow = i => {
    const tr = document.createElement('tr');
    [i, `Запис ${i}`, (i * 7919 % 1000) / 10].forEach(v => {
      const td = document.createElement('td');
      td.textContent = v;
      tr.append(td);
    });
    return tr;
  };

  const clear = () => tbody.replaceChildren();

  function variantA(forceEachIteration) {
    clear();
    const t0 = performance.now();
    for (let i = 1; i <= N; i++) {
      tbody.appendChild(makeRow(i));
      if (forceEachIteration) void table.offsetHeight;   // примусовий Reflow
    }
    void table.offsetHeight;                              // підсумковий layout
    return performance.now() - t0;
  }

  function variantB() {
    clear();
    const t0 = performance.now();
    const frag = document.createDocumentFragment();
    for (let i = 1; i <= N; i++) frag.appendChild(makeRow(i));
    tbody.appendChild(frag);                              // одна вставка
    void table.offsetHeight;
    return performance.now() - t0;
  }

  const fmt = ms => ms.toFixed(2);

  document.getElementById('run-a').addEventListener('click', () => {
    const t = variantA(forceChk.checked);
    log.textContent = `Варіант А (пряма вставка${forceChk.checked ? ', Reflow на кожній ітерації' : ''}): ${fmt(t)} мс`;
  });

  document.getElementById('run-b').addEventListener('click', () => {
    const t = variantB();
    log.textContent = `Варіант Б (DocumentFragment): ${fmt(t)} мс`;
  });

  document.getElementById('run-both').addEventListener('click', () => {
    const RUNS = 5;
    resBody.replaceChildren();
    let sumA = 0, sumB = 0;
    variantA(false); variantB();                          // прогрів JIT
    for (let r = 1; r <= RUNS; r++) {
      const a = variantA(forceChk.checked);
      const b = variantB();
      sumA += a; sumB += b;
      const tr = document.createElement('tr');
      [r, fmt(a), fmt(b), (a / b).toFixed(2) + '×'].forEach(v => {
        const td = document.createElement('td'); td.textContent = v; tr.append(td);
      });
      resBody.append(tr);
    }
    const avgA = sumA / RUNS, avgB = sumB / RUNS;
    const tr = document.createElement('tr');
    ['Середнє', fmt(avgA), fmt(avgB), (avgA / avgB).toFixed(2) + '×'].forEach(v => {
      const td = document.createElement('td'); td.textContent = v; td.style.fontWeight = '600'; tr.append(td);
    });
    resBody.append(tr);
    resTable.classList.remove('hidden');
    log.textContent =
      `Рядків: ${N}, запусків: ${RUNS}${forceChk.checked ? ' (А з Reflow на кожній ітерації)' : ''}\n` +
      `А (пряма вставка):   ${fmt(avgA)} мс (середнє)\n` +
      `Б (DocumentFragment): ${fmt(avgB)} мс (середнє)\n` +
      `Fragment швидший у ${(avgA / avgB).toFixed(2)} раза`;
    console.log('Бенчмарк', { avgA, avgB });
  });
})();

/* ============ Завдання 3. SPA-роутер (History API) ============ */
(() => {
  const view = document.getElementById('view');
  const tabs = document.querySelectorAll('#tabs a');
  const urlDisplay = document.getElementById('url-display');
  const historyLen = document.getElementById('history-len');

  const dl = pairs => {
    const el = document.createElement('dl');
    pairs.forEach(([k, v]) => {
      const dt = document.createElement('dt'); dt.textContent = k;
      const dd = document.createElement('dd'); dd.textContent = v;
      el.append(dt, dd);
    });
    return el;
  };
  const heading = t => { const h = document.createElement('h3'); h.textContent = t; return h; };
  const para = t => { const p = document.createElement('p'); p.textContent = t; return p; };

  const routes = {
    home() {
      return [heading('Головна'),
        para('Лабораторна робота №3 з дисципліни «Програмування клієнтських систем». ' +
             'Тема: Об\'єктні моделі браузера — DOM та BOM.'),
        para('Перемикайте вкладки та користуйтеся кнопками «Назад» / «Вперед» браузера: сторінка не перезавантажується.')];
    },
    profile() {
      return [heading('Профіль'), dl([
        ['ПІБ', 'Каплюк Тарас Тарасович'],
        ['Група', 'ШІ-23'],
        ['Кафедра', 'Систем штучного інтелекту'],
        ['Інститут', 'ІКНІ, Національний університет «Львівська політехніка»'],
        ['Викладач', 'Гасько Р. Т.'],
      ])];
    },
    settings() {
      const wrap = document.createElement('div');
      const label = document.createElement('label');
      const chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.checked = document.body.classList.contains('dark');
      chk.addEventListener('change', () => document.body.classList.toggle('dark', chk.checked));
      label.append(chk, ' Темна тема');
      wrap.append(label);
      return [heading('Налаштування'), wrap];
    },
  };

  const routeFromLocation = () => {
    const name = location.hash.replace(/^#\/?/, '');
    return name in routes ? name : 'home';
  };

  function render(name) {
    view.replaceChildren(...routes[name]());
    tabs.forEach(a => {
      const active = a.dataset.route === name;
      a.classList.toggle('active', active);
      a.setAttribute('aria-selected', active);
    });
    urlDisplay.textContent = location.href.replace(/^.*\/\//, '');
    historyLen.textContent = history.length;
  }

  function navigate(name) {
    if (name === routeFromLocation() && location.hash) return;
    history.pushState({ route: name }, '', `#/${name}`);   // без перезавантаження
    render(name);
  }

  document.getElementById('tabs').addEventListener('click', e => {
    const a = e.target.closest('a[data-route]');
    if (!a) return;
    e.preventDefault();
    navigate(a.dataset.route);
  });

  window.addEventListener('popstate', e => {
    render(e.state?.route ?? routeFromLocation());          // «Назад» / «Вперед»
  });

  history.replaceState({ route: routeFromLocation() }, '');
  render(routeFromLocation());
})();

/* ============ Завдання 4. Делегування подій ============ */
(() => {
  const container = document.getElementById('container');
  const info = document.getElementById('fact-info');

  const facts = [
    ['DOM', 'Дерево вузлів, що представляє HTML-документ.', 'Node Tree'],
    ['BOM', 'Browser Object Model: window, location, history, navigator.', 'window'],
    ['Reflow', 'Перерахунок геометрії елементів сторінки.', 'Layout'],
    ['Repaint', 'Перемальовування без зміни геометрії.', 'Paint'],
    ['Bubbling', 'Подія спливає від target до кореня.', 'Event'],
    ['Capturing', 'Подія занурюється від кореня до target.', 'Event'],
    ['pushState', 'Додає запис в історію без перезавантаження.', 'History'],
    ['Fragment', 'Легковаговий контейнер вузлів у пам\'яті.', 'DOM'],
  ];

  let counter = 0;
  function createItem([title, text, badge]) {
    counter++;
    const div = document.createElement('div');
    div.className = 'item';
    div.dataset.id = counter;
    const h = document.createElement('h4'); h.textContent = title;
    const p = document.createElement('p'); p.textContent = text;
    const b = document.createElement('span'); b.className = 'badge'; b.textContent = badge;
    div.append(h, p, b);
    return div;
  }

  const frag = document.createDocumentFragment();
  facts.forEach(f => frag.append(createItem(f)));
  container.append(frag);

  // Єдиний обробник на батьківському контейнері
  container.addEventListener('click', e => {
    const item = e.target.closest('.item');
    if (!item || !container.contains(item)) return;
    container.querySelectorAll('.item.selected').forEach(i => i.classList.remove('selected'));
    item.classList.add('selected');
    info.textContent =
      `Клік по <${e.target.tagName.toLowerCase()}>, знайдено .item №${item.dataset.id}: ` +
      `«${item.querySelector('h4').textContent}» — ${item.querySelector('p').textContent}`;
  });

  document.getElementById('add-fact').addEventListener('click', () => {
    container.append(createItem([`Новий факт ${counter + 1}`, 'Додано динамічно — слухач не потрібен.', 'dynamic']));
  });
})();
