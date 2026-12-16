# Лабораторна робота №3 — DOM та BOM

Дисципліна: Програмування клієнтських систем. Виконав: Каплюк Тарас Тарасович, ШІ-23.

Статична HTML/JS-сторінка без залежностей і збірки.

## Запуск
- Відкрити `index.html` у браузері, або
- `python -m http.server 8000` → http://localhost:8000, або
- GitHub Pages: Settings → Pages → Deploy from branch → `main` / root.

## Структура
- `index.html` — розмітка
- `style.css` — стилі
- `script.js` — логіка чотирьох завдань

## Завдання
1. **Список задач** — `createElement` + `textContent` (без `innerHTML`), фільтри, чекбокс, видалення; XSS-тест у даних.
2. **DocumentFragment** — порівняння вставки 2000 рядків (`performance.now()`), режим із Reflow на кожній ітерації.
3. **SPA-роутер** — `history.pushState()` + `popstate`, вкладки «Головна / Профіль / Налаштування» (URL виду `#/profile`).
4. **Делегування подій** — один слухач на `#container`, `event.target.closest('.item')`.
