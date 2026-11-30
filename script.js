/* =========================================================
   Guía 3: Conceptos fundamentales de programación
   ---------------------------------------------------------
   Contenido de este archivo:
   1. Utilidades
   2. Estado y almacenamiento (localStorage)
   3. Resaltado de sintaxis y bloques de código con botón Copiar
   4. Datos de los ejercicios
   5. Datos de la evaluación final
   6. Navegación entre secciones
   7. Progreso (lectura y avance general)
   8. Ejercicios interactivos
   9. Evaluación final
   10. Demo de la variable (Tema 3)
   11. Inicio
   ========================================================= */
(function () {
  'use strict';

  /* =======================================================
     1. UTILIDADES
     ======================================================= */
  const $ = (selector, root) => (root || document).querySelector(selector);

  // Crea un elemento con clase y texto opcionales
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // Escapa caracteres especiales de HTML
  function esc(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Texto con `código` en línea convertido a <code>
  function fmt(text) {
    return esc(text).replace(/`([^`]+)`/g, '<code>$1</code>');
  }

  /* =======================================================
     2. ESTADO Y ALMACENAMIENTO
     ======================================================= */
  const STORAGE_KEY = 'conceptos_programacion_v1';

  function defaultState() {
    return { topics: {}, exercises: {}, quiz: null, current: 0 };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      return Object.assign(defaultState(), JSON.parse(raw));
    } catch (e) {
      return defaultState();
    }
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      /* Si el navegador bloquea el almacenamiento, la guía sigue funcionando sin guardar. */
    }
  }

  /* =======================================================
     3. RESALTADO DE SINTAXIS Y BLOQUES DE CÓDIGO
     ======================================================= */
  // Cada regla: clase CSS + patrón (sin grupos de captura internos)
  const RULES = {
    psc: [
      { cls: 'comment', src: '\\/\\/[^\\n]*' },
      { cls: 'string', src: '"[^"\\n]*"|\'[^\'\\n]*\'' },
      { cls: 'keyword', src: '\\b(?:Algoritmo|FinAlgoritmo|Definir|Como|Escribir|Leer|Si|Entonces|SiNo|FinSi|Segun|Hacer|De Otro Modo|FinSegun|Mientras|FinMientras|Repetir|Hasta Que|Hasta|Para|Con Paso|FinPara|Y|O|No)\\b' },
      { cls: 'type', src: '\\b(?:Entero|Real|Cadena|Logico)\\b' },
      { cls: 'lit', src: '\\b(?:Verdadero|Falso)\\b' },
      { cls: 'number', src: '\\b\\d+(?:\\.\\d+)?\\b' },
      { cls: 'op', src: '<-|<>|<=|>=|[=<>]|[+\\-*\\/%^]' }
    ],
    py: [
      { cls: 'comment', src: '#[^\\n]*' },
      { cls: 'string', src: '"[^"\\n]*"|\'[^\'\\n]*\'' },
      { cls: 'keyword', src: '\\b(?:if|elif|else|while|for|in|match|case|break|and|or|not|class|def|None)\\b' },
      { cls: 'lit', src: '\\b(?:True|False)\\b' },
      { cls: 'func', src: '\\b(?:print|input|range|int|float|str)\\b' },
      { cls: 'number', src: '\\b\\d+(?:\\.\\d+)?\\b' },
      { cls: 'op', src: '==|!=|<=|>=|\\*\\*|[+\\-*\\/%=<>]' }
    ]
  };

  // Un solo patrón por lenguaje (PSeInt no distingue mayúsculas; Python sí)
  const REGEXES = {};
  Object.keys(RULES).forEach(function (lang) {
    const source = RULES[lang].map(function (r) { return '(' + r.src + ')'; }).join('|');
    REGEXES[lang] = { source: source, flags: lang === 'psc' ? 'gi' : 'g' };
  });

  // Devuelve el código ya resaltado (HTML seguro)
  function highlight(code, lang) {
    if (!REGEXES[lang]) return esc(code);
    const rules = RULES[lang];
    const re = new RegExp(REGEXES[lang].source, REGEXES[lang].flags);
    let out = '';
    let last = 0;
    let m;
    while ((m = re.exec(code)) !== null) {
      out += esc(code.slice(last, m.index));
      let cls = null;
      for (let g = 1; g <= rules.length; g++) {
        if (m[g] !== undefined) { cls = rules[g - 1].cls; break; }
      }
      out += '<span class="tok-' + cls + '">' + esc(m[0]) + '</span>';
      last = re.lastIndex;
      if (m[0].length === 0) re.lastIndex++;
    }
    return out + esc(code.slice(last));
  }

  const LANG_LABELS = { psc: 'PSeInt', py: 'Python', out: 'Resultado' };

  // Copia texto al portapapeles (con alternativa para navegadores antiguos)
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand('copy') ? resolve() : reject();
      } catch (e) {
        reject(e);
      } finally {
        document.body.removeChild(area);
      }
    });
  }

  // Construye un bloque de código completo: encabezado, botón Copiar y código resaltado
  function buildCodeBlock(lang, code) {
    const wrap = el('div', 'code-block code-' + lang);
    const head = el('div', 'code-head');
    head.appendChild(el('span', '', LANG_LABELS[lang] || lang));

    if (lang !== 'out') {
      const btn = el('button', 'copy-btn', 'Copiar');
      btn.type = 'button';
      btn.setAttribute('aria-label', 'Copiar código ' + LANG_LABELS[lang]);
      btn.addEventListener('click', function () {
        copyText(code).then(function () {
          btn.textContent = '¡Copiado!';
        }).catch(function () {
          btn.textContent = 'No se pudo copiar';
        }).then(function () {
          setTimeout(function () { btn.textContent = 'Copiar'; }, 1600);
        });
      });
      head.appendChild(btn);
    }

    const pre = el('pre');
    const codeEl = el('code');
    codeEl.innerHTML = lang === 'out' ? esc(code) : highlight(code, lang);
    pre.appendChild(codeEl);
    wrap.appendChild(head);
    wrap.appendChild(pre);
    return wrap;
  }

  // Convierte todos los <pre data-code="..."> del HTML en bloques de código
  function enhanceStaticCode() {
    document.querySelectorAll('pre[data-code]').forEach(function (pre) {
      const lang = pre.getAttribute('data-code');
      const code = pre.textContent.replace(/^\n+|\s+$/g, '');
      pre.replaceWith(buildCodeBlock(lang, code));
    });
  }

  /* =======================================================
     4. DATOS DE LOS EJERCICIOS
     Cada solución es una lista de bloques:
       ['p', texto]  párrafo     ['ul', [..]]  lista
       ['psc', código]  ['py', código]  ['out', salida]
     ======================================================= */
  const LEVELS = [
    { n: 1, title: 'Nivel 1: Comprensión', desc: 'Interpreta operaciones, valores booleanos, índices y slicing sin ejecutar el código.' },
    { n: 2, title: 'Nivel 2: Aplicación', desc: 'Elige el código correcto para manipular texto, listas, condiciones y conversiones.' },
    { n: 3, title: 'Nivel 3: Integración', desc: 'Combina varios módulos en programas completos.' }
  ];
  const STEPS = ['Lee el enunciado y los datos de ejemplo.', 'Piensa el resultado antes de mirar las opciones.', 'Elige una opción y pulsa Comprobar respuesta. Si te atoras, usa la pista.'];
  // [nivel, título, enunciado, opciones, índice correcto, explicación, pista, código (opcional)]
  const RAW = [
    [1, 'Resultado de operaciones aritméticas', '¿Cuál es el resultado de `17 // 5 + 17 % 5`?', ['3', '5', '6', '7'], 1, '17 // 5 = 3 y 17 % 5 = 2 (3 x 5 = 15 y sobran 2). Entonces 3 + 2 = 5.', 'Resuelve primero // y % (mismo nivel) y suma al final.'],
    [1, 'Valores booleanos', 'Con `a = 7`, ¿qué valor produce `a != 7 or a >= 7`?', ['True', 'False', '7', 'Un error'], 0, '`a != 7` es False y `a >= 7` es True. `False or True` da True.', 'Evalúa cada comparación por separado y luego aplica or.'],
    [1, 'Índices en cadenas', 'Con la cadena de abajo, ¿qué muestra `print(palabra[-2])`?', ['N', 'O', 'H', 'T'], 1, '-1 es la última letra (N) y -2 la penúltima (O).', 'Cuenta desde el final: -1, -2...', 'palabra = "PYTHON"'],
    [1, 'Índices en listas', '¿Qué muestra `print(frutas[3])`?', ['uva', 'naranja', 'IndexError', 'pera'], 1, 'Los índices van del 0 al 3: manzana, pera, uva, naranja. El 3 es «naranja».', 'Python empieza a contar en 0.', 'frutas = ["manzana", "pera", "uva", "naranja"]'],
    [1, 'Interpreta un slice', '¿Qué muestra `print(texto[4:8])`?', ['ROGR', 'RAMA', 'RAMAC', 'PROG'], 1, 'Toma los índices 4, 5, 6 y 7 (R, A, M, A). El 8 no se incluye.', 'Escribe los índices de cada letra y recuerda que el final no se incluye.', 'texto = "PROGRAMACION"'],
    [1, 'Jerarquía de operaciones', '¿Cuál es el resultado de `2 + 3 * 2 ** 2`?', ['50', '14', '20', '24'], 1, 'Primero 2 ** 2 = 4, luego 3 * 4 = 12 y al final 2 + 12 = 14.', 'Orden: potencia, multiplicación, suma.'],
    [2, 'Manipula una cadena', '¿Qué instrucción muestra las últimas tres letras («los») de `nombre`?', ['`nombre[3]`', '`nombre[-3:]`', '`nombre[:-3]`', '`nombre[-3]`'], 1, '`[-3:]` empieza en el antepenúltimo carácter y llega al final.', 'Un índice negativo en el inicio del slice cuenta desde el final.', 'nombre = "Carlos"'],
    [2, 'Lista de productos', 'Después de ejecutar el código, ¿qué muestran `print(productos[-1])` y `print(len(productos))`?', ['huevo y 4', 'queso y 3', 'huevo y 3', 'yogur y 4'], 0, 'append agrega «huevo» al final: hay 4 elementos y el último es «huevo».', 'append agrega al final y len cuenta los elementos.', 'productos = ["pan", "leche", "queso"]\nproductos.append("huevo")\nproductos[1] = "yogur"'],
    [2, 'Operadores lógicos', 'Con los datos de abajo, ¿qué valor da `edad >= 18 and credencial`?', ['True', 'False', '17', 'Un error'], 1, '`17 >= 18` es False; con and, basta una falsa para que el resultado sea False.', 'and exige que las dos condiciones sean verdaderas.', 'edad = 17\ncredencial = True'],
    [2, 'Convierte texto a números', '¿Qué instrucción calcula correctamente el total (360)?', ['`precio_txt * cantidad_txt`', '`precio_txt + cantidad_txt`', '`int(precio_txt) * int(cantidad_txt)`', '`str(precio_txt) * 3`'], 2, 'Hay que convertir ambos textos a entero antes de multiplicar: 120 * 3 = 360.', 'Los datos son cadenas; conviértelos antes de operar.', 'precio_txt = "120"\ncantidad_txt = "3"'],
    [2, 'Entrada de datos', 'Si el usuario escribe 20 en `edad = input("Edad: ")`, ¿de qué tipo es `edad`?', ['int', 'float', 'str', 'bool'], 2, 'input() siempre devuelve una cadena, aunque se escriba un número.', 'Recuerda lo que devuelve input().'],
    [3, 'Nombre completo y longitud', 'Con los datos de abajo, ¿qué instrucciones extraen «Ana» y obtienen la longitud total (15)?', ['`nombre_completo[:3]` y `len(nombre_completo)`', '`nombre_completo[3]` y `len(nombre_completo)`', '`nombre_completo[:3]` y `nombre_completo.length`', '`nombre_completo[1:3]` y `len(nombre_completo) - 1`'], 0, '`[:3]` toma los índices 0, 1 y 2 («Ana») y `len()` cuenta todos los caracteres, espacios incluidos (15).', 'Para tomar desde el inicio, omite el primer número del slice.', 'nombre_completo = "Ana María López"'],
    [3, 'Calificaciones y condiciones', '¿Qué valores tienen `promedio` y `aprueba` al ejecutar el código?', ['8.5 y True', '8.5 y False', '34 y True', '8.0 y True'], 0, 'La suma es 34 y 34 / 4 = 8.5. Además 8.5 >= 7 y 8 >= 6 son True, así que aprueba es True.', 'Suma las calificaciones y divide entre len(califs).', 'califs = [8, 9, 7, 10]\npromedio = (califs[0] + califs[1] + califs[2] + califs[3]) / len(califs)\naprueba = promedio >= 7 and califs[0] >= 6'],
    [3, 'Inventario con f-strings', '¿Qué muestra el programa?', ['Producto: cuaderno, total: 3', 'Producto: cuaderno, total: 4', 'Producto: lápiz, total: 4', 'Producto: regla, total: 4'], 1, 'append agrega «regla» (ahora hay 4). El índice 1 es «cuaderno».', 'Cuenta los elementos después de agregar y recuerda que el índice 1 es el segundo.', 'inventario = ["lápiz", "cuaderno", "goma"]\ninventario.append("regla")\nproducto = inventario[1]\nprint(f"Producto: {producto}, total: {len(inventario)}")']
  ];
  const EXERCISES = RAW.map(function (r, i) {
    return { id: i + 1, level: r[0], title: r[1], desc: r[2], options: r[3], answer: r[4], why: r[5], hint: r[6], code: r[7] };
  });

  /* =======================================================
     5. DATOS DE LA EVALUACIÓN FINAL
     topic = tema que se recomienda repasar si se falla
     ======================================================= */
  const QUIZ = [
    { topic: 'Identificadores y nombres de variables', q: '¿Cuál es un nombre de variable válido en Python?', options: ['`2nombre`', '`mi_edad`', '`class`', '`precio total`'], answer: 1, why: 'No puede empezar con número, tener espacios ni ser palabra reservada.' },
    { topic: 'Identificadores y nombres de variables', q: '`edad`, `Edad` y `EDAD` son...', options: ['La misma variable', 'Tres variables diferentes', 'Un error', 'Palabras reservadas'], answer: 1, why: 'Python distingue entre mayúsculas y minúsculas.' },
    { topic: 'Operadores aritméticos', q: '¿Cuál es el resultado de `10 // 3`?', options: ['3.33', '3', '1', '4'], answer: 1, why: '`//` es la división entera: descarta los decimales.' },
    { topic: 'Operadores aritméticos', q: '¿Cuál es el resultado de `10 % 3`?', options: ['0', '1', '3', '3.33'], answer: 1, why: 'El módulo es el residuo: 3 x 3 = 9 y sobra 1.' },
    { topic: 'Jerarquía de operaciones', q: '¿Cuál es el resultado de `5 + 3 * 2`?', options: ['16', '11', '13', '10'], answer: 1, why: 'La multiplicación va antes: 3 * 2 = 6 y luego 5 + 6 = 11.' },
    { topic: 'Operadores de comparación', q: '¿Qué operador comprueba si dos valores son iguales?', options: ['`=`', '`==`', '`!=`', '`<-`'], answer: 1, why: '`=` asigna y `==` compara.' },
    { topic: 'Operadores de comparación', q: '¿Qué guarda `resultado = 10 > 5`?', options: ['10', '5', 'True', 'False'], answer: 2, why: 'La comparación produce un valor booleano: True.' },
    { topic: 'Operadores lógicos', q: '¿Cuál es el resultado de `True and False`?', options: ['True', 'False', 'None', 'Un error'], answer: 1, why: 'and exige que ambas sean verdaderas.' },
    { topic: 'Tablas de verdad', q: '¿Cuándo es falsa la expresión `A or B`?', options: ['Cuando A es falsa', 'Cuando B es falsa', 'Solo cuando ambas son falsas', 'Nunca'], answer: 2, why: 'or es verdadera si al menos una lo es.' },
    { topic: 'Tablas de verdad', q: '¿Cuál es el resultado de `not (5 > 3)`?', options: ['True', 'False', '5', '3'], answer: 1, why: '`5 > 3` es True y not lo invierte a False.' },
    { topic: 'Índices positivos y negativos', q: 'Con `palabra = "PYTHON"`, ¿qué es `palabra[-1]`?', options: ['P', 'N', 'O', 'Error'], answer: 1, why: '-1 es el último carácter.' },
    { topic: 'Slicing', q: 'Con `texto = "PROGRAMACION"`, ¿qué es `texto[:4]`?', options: ['PROGR', 'PROG', 'ROGR', 'RAMA'], answer: 1, why: 'Toma los índices 0 a 3; el 4 no se incluye.' },
    { topic: 'Slicing', q: 'Si `n = [10, 20, 30, 40, 50]`, ¿qué es `n[1:4]`?', options: ['[10, 20, 30]', '[20, 30, 40]', '[20, 30, 40, 50]', '[30, 40, 50]'], answer: 1, why: 'Índices 1, 2 y 3; el final no se incluye.' },
    { topic: 'Cadenas de texto', q: '¿Qué ocurre con `palabra[0] = "p"` si `palabra` es una cadena?', options: ['Cambia la primera letra', 'Da TypeError, porque las cadenas son inmutables', 'Borra la cadena', 'Agrega una letra'], answer: 1, why: 'No se puede modificar un carácter de una cadena; hay que crear otra.' },
    { topic: 'Listas en Python', q: '¿Qué método agrega un elemento al final de una lista?', options: ['`add()`', '`append()`', '`insert()`', '`push()`'], answer: 1, why: '`append()` agrega al final.' },
    { topic: 'Conversión de tipos', q: '¿Cuál es el resultado de `int("20") + 5`?', options: ['"205"', '25', '20', 'Un error'], answer: 1, why: 'int() convierte el texto a número y entonces + suma.' },
    { topic: 'Entrada y salida de datos', q: '¿Qué tipo de dato devuelve siempre `input()`?', options: ['int', 'float', 'str', 'bool'], answer: 2, why: 'input() devuelve cadenas, aunque se escriban números.' },
    { topic: 'Errores comunes', q: '¿Cuándo aparece un `NameError`?', options: ['Cuando se usa una variable que no existe o está mal escrita', 'Cuando falta un paréntesis', 'Cuando se divide entre cero', 'Cuando se convierte mal un número'], answer: 0, why: 'NameError indica que Python no conoce ese nombre.' }
  ];

  /* =======================================================
     6. NAVEGACIÓN ENTRE SECCIONES
     ======================================================= */
  const sections = Array.prototype.slice.call(document.querySelectorAll('.panel'));
  const sidebar = $('#sidebar');
  const overlay = $('#overlay');
  const menuBtn = $('#menuBtn');
  const navList = $('#navList');
  const prevBtn = $('#prevBtn');
  const nextBtn = $('#nextBtn');
  const doneBtn = $('#doneBtn');
  const pagerInfo = $('#pagerInfo');
  const pagerMid = $('.pager-mid');
  const topbarTitle = $('#topbarTitle');

  const TOPIC_COUNT = sections.filter(function (s) { return s.dataset.kind === 'topic'; }).length;
  let navButtons = [];

  function sectionLabel(i) {
    const sec = sections[i];
    if (sec.dataset.kind === 'topic') return String(i + 1);
    return sec.dataset.kind === 'exercises' ? '✎' : '★';
  }

  function buildNav() {
    navList.innerHTML = '';
    navButtons = [];
    sections.forEach(function (sec, i) {
      if (i === 0) navList.appendChild(el('li', 'nav-divider', 'Módulos'));
      if (sec.dataset.kind === 'exercises') navList.appendChild(el('li', 'nav-divider', 'Práctica'));
      const li = el('li');
      const btn = el('button', 'nav-item');
      btn.type = 'button';
      btn.appendChild(el('span', 'nav-num', sectionLabel(i)));
      btn.appendChild(el('span', 'nav-text', sec.dataset.nav));
      btn.addEventListener('click', function () { showSection(i); });
      li.appendChild(btn);
      navList.appendChild(li);
      navButtons.push(btn);
    });
  }

  // ¿La sección i está completada?
  function isSectionDone(i) {
    const sec = sections[i];
    if (sec.dataset.kind === 'topic') return !!state.topics[sec.id];
    if (sec.dataset.kind === 'exercises') return exercisesDoneCount() === EXERCISES.length;
    return !!state.quiz;
  }

  function showSection(index, options) {
    options = options || {};
    if (index < 0 || index >= sections.length) return;
    state.current = index;
    saveState();

    sections.forEach(function (sec, k) { sec.classList.toggle('active', k === index); });

    const sec = sections[index];
    topbarTitle.textContent = sec.dataset.kind === 'topic'
      ? 'Módulo ' + (index + 1) + ' · ' + sec.dataset.nav
      : sec.dataset.nav;

    closeMenu();
    updatePager();
    updateNav();

    if (!options.noHash) {
      try { history.replaceState(null, '', '#' + sec.id); } catch (e) { /* ignorar */ }
    }
    if (!options.noScroll) window.scrollTo(0, 0);
    updateScrollBar();
  }

  function updateNav() {
    navButtons.forEach(function (btn, i) {
      const active = i === state.current;
      const done = isSectionDone(i);
      btn.classList.toggle('active', active);
      btn.classList.toggle('done', done);
      btn.querySelector('.nav-num').textContent = done ? '✓' : sectionLabel(i);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
  }

  // Botones inferiores: anterior, completar y siguiente
  function updatePager() {
    const i = state.current;
    const sec = sections[i];
    prevBtn.disabled = i === 0;
    nextBtn.disabled = i === sections.length - 1;
    nextBtn.textContent = i === sections.length - 2 ? 'Ir a la evaluación →' : 'Siguiente →';

    if (sec.dataset.kind === 'topic') {
      const done = !!state.topics[sec.id];
      doneBtn.hidden = false;
      doneBtn.classList.toggle('is-done', done);
      doneBtn.textContent = done ? '✓ Tema completado (clic para desmarcar)' : 'Marcar tema como completado';
      pagerInfo.textContent = 'Sección ' + (i + 1) + ' de ' + sections.length;
    } else {
      doneBtn.hidden = true;
      if (sec.dataset.kind === 'exercises') {
        pagerInfo.textContent = exercisesDoneCount() + ' de ' + EXERCISES.length + ' ejercicios completados';
      } else {
        pagerInfo.textContent = state.quiz
          ? 'Última calificación: ' + state.quiz.last + ' de ' + state.quiz.total
          : 'Aún no has resuelto la evaluación';
      }
    }
  }

  /* ----- Menú en móviles ----- */
  function openMenu() {
    sidebar.classList.add('open');
    overlay.classList.add('show');
    menuBtn.setAttribute('aria-expanded', 'true');
  }
  function closeMenu() {
    sidebar.classList.remove('open');
    overlay.classList.remove('show');
    menuBtn.setAttribute('aria-expanded', 'false');
  }

  prevBtn.addEventListener('click', function () { showSection(state.current - 1); });
  nextBtn.addEventListener('click', function () { showSection(state.current + 1); });
  menuBtn.addEventListener('click', function () {
    sidebar.classList.contains('open') ? closeMenu() : openMenu();
  });
  overlay.addEventListener('click', closeMenu);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });

  doneBtn.addEventListener('click', function () {
    const sec = sections[state.current];
    if (sec.dataset.kind !== 'topic') return;
    state.topics[sec.id] = !state.topics[sec.id];
    saveState();
    updateProgress();
    updatePager();
  });

  // Enlaces internos (por ejemplo, los subtemas 6.1 a 6.4) y botones atrás / adelante del navegador
  function goToHash(hash, scrollToTarget) {
    const id = decodeURIComponent((hash || '').replace('#', ''));
    if (!id) return false;
    const target = document.getElementById(id);
    if (!target) return false;
    const panel = target.closest('.panel');
    if (!panel) return false;
    const index = sections.indexOf(panel);
    const changed = index !== state.current;
    if (changed) showSection(index, { noScroll: true, noHash: true });
    if (scrollToTarget && target !== panel) target.scrollIntoView();
    else if (changed) window.scrollTo(0, 0);
    return true;
  }
  window.addEventListener('hashchange', function () { goToHash(location.hash, true); });

  /* =======================================================
     7. PROGRESO
     ======================================================= */
  const scrollBar = $('#scrollBar');

  // Progreso de lectura de la sección actual
  function updateScrollBar() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 100;
    scrollBar.style.width = pct + '%';
  }
  window.addEventListener('scroll', updateScrollBar, { passive: true });
  window.addEventListener('resize', updateScrollBar);

  function topicsDoneCount() {
    return sections.filter(function (s) { return s.dataset.kind === 'topic' && state.topics[s.id]; }).length;
  }
  function exercisesDoneCount() {
    return EXERCISES.filter(function (ex) { return state.exercises[ex.id] && state.exercises[ex.id].done; }).length;
  }

  // Avance general: temas + ejercicios + evaluación
  function updateProgress() {
    const total = TOPIC_COUNT + EXERCISES.length + 1;
    const done = topicsDoneCount() + exercisesDoneCount() + (state.quiz ? 1 : 0);
    const pct = Math.round((done / total) * 100);

    $('#sideMeterFill').style.width = pct + '%';
    $('#topMeterFill').style.width = pct + '%';
    $('#sideProgressText').textContent = pct + '%';
    $('#topProgressText').textContent = pct + '%';
    $('#sideMeter').setAttribute('aria-valuenow', String(pct));
    $('#sideDetail').textContent =
      'Módulos: ' + topicsDoneCount() + '/' + TOPIC_COUNT +
      ' · Ejercicios: ' + exercisesDoneCount() + '/' + EXERCISES.length +
      ' · Evaluación: ' + (state.quiz ? 'hecha' : 'pendiente');

    $('#exerciseSummary').textContent =
      'Has completado ' + exercisesDoneCount() + ' de ' + EXERCISES.length + ' ejercicios.';
    updateNav();
  }

  /* =======================================================
     8. EJERCICIOS INTERACTIVOS
     ======================================================= */
  // Dibuja el contenido de una solución
  function renderSolution(container, blocks) {
    container.appendChild(el('h4', '', 'Solución'));
    blocks.forEach(function (block) {
      const kind = block[0];
      const content = block[1];
      if (kind === 'p') {
        const p = el('p');
        p.innerHTML = fmt(content);
        container.appendChild(p);
      } else if (kind === 'ul') {
        const ul = el('ul');
        content.forEach(function (item) {
          const li = el('li');
          li.innerHTML = fmt(item);
          ul.appendChild(li);
        });
        container.appendChild(ul);
      } else {
        container.appendChild(buildCodeBlock(kind, content));
      }
    });
  }

  function renderExercises() {
    const list = $('#exerciseList');
    list.innerHTML = '';

    LEVELS.forEach(function (level) {
      list.appendChild(el('h2', 'level-title', level.title));
      list.appendChild(el('p', 'muted', level.desc));

      EXERCISES.filter(function (ex) { return ex.level === level.n; }).forEach(function (ex) {
        const saved = state.exercises[ex.id] || {};
        const card = el('article', 'card exercise');
        card.id = 'ex-' + ex.id;

        // Encabezado: número, título y estado
        const head = el('div', 'ex-head');
        head.appendChild(el('span', 'ex-num', 'Ejercicio ' + ex.id));
        head.appendChild(el('h3', '', ex.title));
        const status = el('span', 'ex-status');
        head.appendChild(status);
        card.appendChild(head);

        // Descripción e instrucciones
        const desc = el('p');
        desc.innerHTML = fmt(ex.desc);
        card.appendChild(desc);
        const ol = el('ol', 'ex-steps');
        STEPS.forEach(function (s) { ol.appendChild(el('li', '', s)); });
        card.appendChild(ol);

        if (ex.code) card.appendChild(buildCodeBlock('py', ex.code));

        // Opciones de respuesta
        const box = el('div', 'ex-options');
        const fb = el('p', 'q-expl');
        fb.hidden = true;
        fb.setAttribute('role', 'status');
        const clearMarks = function () {
          Array.prototype.forEach.call(box.children, function (o) { o.classList.remove('correct', 'wrong'); });
          fb.hidden = true;
        };
        ex.options.forEach(function (text, oi) {
          const opt = el('label', 'opt');
          const input = el('input');
          input.type = 'radio';
          input.name = 'ex' + ex.id;
          input.checked = saved.pick === oi;
          input.addEventListener('change', function () {
            state.exercises[ex.id] = Object.assign({}, state.exercises[ex.id], { pick: oi });
            saveState();
            clearMarks();
          });
          const span = el('span');
          span.innerHTML = fmt(text);
          opt.appendChild(input);
          opt.appendChild(span);
          box.appendChild(opt);
        });
        card.appendChild(box);
        card.appendChild(fb);
        const hintBox = el('p', 'q-expl');
        hintBox.hidden = true;
        hintBox.innerHTML = '<strong>Pista:</strong> ' + fmt(ex.hint);
        card.appendChild(hintBox);

        // Solución oculta
        const solution = el('div', 'ex-solution');
        solution.hidden = true;
        renderSolution(solution, [['p', 'Respuesta correcta: ' + ex.options[ex.answer]], ['p', ex.why]]);

        // Botones
        const actions = el('div', 'ex-actions');
        const checkBtn = el('button', 'btn btn-primary', 'Comprobar respuesta');
        checkBtn.type = 'button';
        const solBtn = el('button', 'btn', 'Ver solución');
        solBtn.type = 'button';
        solBtn.setAttribute('aria-expanded', 'false');
        solBtn.addEventListener('click', function () {
          solution.hidden = !solution.hidden;
          solBtn.textContent = solution.hidden ? 'Ver solución' : 'Ocultar solución';
          solBtn.setAttribute('aria-expanded', String(!solution.hidden));
        });

        const doneButton = el('button', 'btn btn-done');
        doneButton.type = 'button';
        const refresh = function () {
          const done = !!(state.exercises[ex.id] && state.exercises[ex.id].done);
          card.classList.toggle('done', done);
          doneButton.classList.toggle('is-done', done);
          doneButton.textContent = done ? '✓ Completado' : 'Marcar como completado';
          status.textContent = done ? 'Completado' : 'Pendiente';
        };
        doneButton.addEventListener('click', function () {
          const current = state.exercises[ex.id] || {};
          state.exercises[ex.id] = Object.assign({}, current, { done: !current.done });
          saveState();
          refresh();
          updateProgress();
          updatePager();
        });

        // Comprobar: marca la opción elegida y, si acierta, completa el ejercicio
        checkBtn.addEventListener('click', function () {
          const pick = (state.exercises[ex.id] || {}).pick;
          clearMarks();
          fb.hidden = false;
          if (pick === undefined) {
            fb.className = 'q-expl';
            fb.textContent = 'Elige una opción primero.';
            return;
          }
          const ok = pick === ex.answer;
          box.children[pick].classList.add(ok ? 'correct' : 'wrong');
          fb.className = 'q-expl ' + (ok ? 'good' : 'bad');
          fb.textContent = ok
            ? '¡Correcto! Abre la solución si quieres repasar la explicación.'
            : 'Todavía no. Vuelve a leer el enunciado e inténtalo de nuevo, o consulta la solución.';
          if (ok) {
            state.exercises[ex.id] = Object.assign({}, state.exercises[ex.id], { done: true });
            saveState();
            refresh();
            updateProgress();
            updatePager();
          }
        });
        refresh();

        const hintBtn = el('button', 'btn', 'Ver pista');
        hintBtn.type = 'button';
        hintBtn.addEventListener('click', function () {
          hintBox.hidden = !hintBox.hidden;
          hintBtn.textContent = hintBox.hidden ? 'Ver pista' : 'Ocultar pista';
        });
        actions.appendChild(checkBtn);
        actions.appendChild(hintBtn);
        actions.appendChild(solBtn);
        actions.appendChild(doneButton);
        card.appendChild(actions);
        card.appendChild(solution);
        list.appendChild(card);
      });
    });
  }

  /* =======================================================
     9. EVALUACIÓN FINAL
     ======================================================= */
  function renderQuizSummary() {
    const box = $('#quizSummary');
    box.textContent = state.quiz
      ? 'Último intento: ' + state.quiz.last + ' de ' + state.quiz.total + ' · Mejor resultado: ' + state.quiz.best + ' de ' + state.quiz.total
      : QUIZ.length + ' preguntas de opción múltiple. Elige una respuesta en cada una y pulsa Calificar.';
  }

  function renderQuiz() {
    const box = $('#quizBox');
    box.innerHTML = '';
    renderQuizSummary();

    const form = el('form');
    form.noValidate = true;

    QUIZ.forEach(function (item, qi) {
      const fs = el('fieldset', 'q');
      const legend = el('legend');
      legend.innerHTML = (qi + 1) + '. ' + fmt(item.q);
      fs.appendChild(legend);

      item.options.forEach(function (text, oi) {
        const opt = el('label', 'opt');
        const input = el('input');
        input.type = 'radio';
        input.name = 'q' + qi;
        input.value = String(oi);
        const span = el('span');
        span.innerHTML = fmt(text);
        opt.appendChild(input);
        opt.appendChild(span);
        fs.appendChild(opt);
      });
      form.appendChild(fs);
    });

    const message = el('p', 'muted');
    message.setAttribute('role', 'status');
    const submit = el('button', 'btn btn-primary', 'Calificar');
    submit.type = 'submit';
    form.appendChild(submit);
    form.appendChild(message);
    box.appendChild(form);

    const results = el('div');
    box.appendChild(results);

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      // Revisar que todas las preguntas tengan respuesta
      const picks = QUIZ.map(function (_, qi) {
        const checked = form.querySelector('input[name="q' + qi + '"]:checked');
        return checked ? Number(checked.value) : null;
      });
      const missing = picks.filter(function (p) { return p === null; }).length;
      if (missing > 0) {
        message.textContent = 'Te faltan ' + missing + ' pregunta(s) por responder.';
        const first = picks.indexOf(null);
        form.querySelectorAll('fieldset')[first].scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      message.textContent = '';

      // Calificar y mostrar retroalimentación por pregunta
      let correct = 0;
      form.querySelectorAll('fieldset').forEach(function (fs, qi) {
        const item = QUIZ[qi];
        const ok = picks[qi] === item.answer;
        if (ok) correct++;
        const labels = fs.querySelectorAll('.opt');
        labels.forEach(function (opt, oi) {
          opt.querySelector('input').disabled = true;
          if (oi === item.answer) opt.classList.add('correct');
          else if (oi === picks[qi]) opt.classList.add('wrong');
        });
        const expl = el('p', 'q-expl ' + (ok ? 'good' : 'bad'));
        expl.innerHTML = '<strong>' + (ok ? 'Correcto. ' : 'Incorrecto. ') + '</strong>' + fmt(item.why);
        fs.appendChild(expl);
      });
      submit.hidden = true;

      // Guardar resultado
      const total = QUIZ.length;
      const best = state.quiz ? Math.max(state.quiz.best, correct) : correct;
      state.quiz = { last: correct, best: best, total: total };
      saveState();
      renderQuizSummary();
      updateProgress();
      updatePager();

      // Tarjeta con la calificación
      const pct = Math.round((correct / total) * 100);
      const grade = ((correct / total) * 10).toFixed(1);
      let msg = 'Repasa los temas y vuelve a intentarlo. ¡Tú puedes!';
      if (pct >= 90) msg = '¡Excelente! Dominas los conceptos fundamentales.';
      else if (pct >= 70) msg = '¡Muy bien! Solo repasa las preguntas que fallaste.';
      else if (pct >= 50) msg = 'Vas por buen camino. Revisa los temas de las preguntas incorrectas.';

      results.innerHTML = '';
      const card = el('div', 'score-card');
      card.setAttribute('role', 'status');
      card.appendChild(el('div', 'score-big', correct + ' / ' + total));
      card.appendChild(el('p', '', 'Calificación: ' + grade + ' de 10 (' + pct + '% de aciertos)'));
      card.appendChild(el('p', '', 'Correctas: ' + correct + ' · Incorrectas: ' + (total - correct)));
      card.appendChild(el('p', '', msg));
      const weak = [];
      QUIZ.forEach(function (item, qi) {
        if (picks[qi] !== item.answer && weak.indexOf(item.topic) === -1) weak.push(item.topic);
      });
      if (weak.length) {
        card.appendChild(el('p', '', 'Temas que necesitas repasar:'));
        const ul = el('ul');
        weak.forEach(function (t) { ul.appendChild(el('li', '', t)); });
        card.appendChild(ul);
      }
      const retry = el('button', 'btn btn-primary', 'Intentar de nuevo');
      retry.type = 'button';
      retry.style.marginTop = '14px';
      retry.addEventListener('click', function () {
        renderQuiz();
        $('#evaluacion').scrollIntoView();
        window.scrollTo(0, 0);
      });
      card.appendChild(retry);
      results.appendChild(card);
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  /* =======================================================
     10. DEMO DE LA VARIABLE (TEMA 3)
     ======================================================= */
  function initDemo() {
    const box = $('#demoBox');
    const value = $('#demoValue');
    if (!box || !value) return;
    let edad = 25;
    function show() {
      value.textContent = String(edad);
      box.classList.remove('flash');
      void box.offsetWidth; // reinicia la animación
      box.classList.add('flash');
    }
    $('#demoInc').addEventListener('click', function () { edad = edad + 1; show(); });
    $('#demoReset').addEventListener('click', function () { edad = 25; show(); });
  }

  /* =======================================================
     10. COMPONENTES INTERACTIVOS (tablas de verdad y probadores)
     ======================================================= */
  function initTruth() {
    document.querySelectorAll('.truth').forEach(function (box) {
      const op = box.dataset.op;
      box.innerHTML = '';
      const mk = function (name) {
        const wrap = el('label', 'tester-f');
        wrap.appendChild(el('span', '', name));
        const s = el('select');
        ['True', 'False'].forEach(function (v) { const o = el('option', '', v); o.value = v; s.appendChild(o); });
        wrap.appendChild(s);
        box.appendChild(wrap);
        return s;
      };
      const A = mk('A');
      const B = op === 'not' ? null : mk('B');
      const out = el('div', 'tester-out');
      box.appendChild(out);
      const upd = function () {
        const a = A.value === 'True', b = B ? B.value === 'True' : false;
        const r = op === 'and' ? a && b : op === 'or' ? a || b : !a;
        const expr = op === 'not' ? 'not ' + A.value : A.value + ' ' + op + ' ' + B.value;
        out.innerHTML = '<code>' + expr + '</code> → <strong class="' + (r ? 'tv-t' : 'tv-f') + '">' + (r ? 'True' : 'False') + '</strong>';
      };
      A.addEventListener('change', upd);
      if (B) B.addEventListener('change', upd);
      upd();
    });
  }

  // Slicing con la misma lógica que Python: [inicio:fin:paso]
  function pySlice(arr, start, stop, step) {
    const n = arr.length, st = step === null ? 1 : step;
    let lo, hi;
    if (st > 0) {
      lo = start === null ? 0 : start;
      hi = stop === null ? n : stop;
      lo = lo < 0 ? Math.max(lo + n, 0) : Math.min(lo, n);
      hi = hi < 0 ? Math.max(hi + n, 0) : Math.min(hi, n);
    } else {
      lo = start === null ? n - 1 : start;
      hi = stop === null ? -1 : stop;
      if (start !== null) lo = lo < 0 ? Math.max(lo + n, -1) : Math.min(lo, n - 1);
      if (stop !== null) hi = hi < 0 ? Math.max(hi + n, -1) : Math.min(hi, n - 1);
    }
    const out = [];
    if (st > 0) { for (let i = lo; i < hi; i += st) out.push(arr[i]); }
    else { for (let i = lo; i > hi; i += st) out.push(arr[i]); }
    return out;
  }

  function initTesters() {
    document.querySelectorAll('.tester').forEach(function (box) {
      box.innerHTML = '';
      const field = function (name, value, width) {
        const l = el('label', 'tester-f');
        l.appendChild(el('span', '', name));
        const i = el('input');
        i.type = 'text';
        i.value = value;
        i.style.width = width;
        l.appendChild(i);
        box.appendChild(l);
        return i;
      };
      const out = el('div', 'tester-out');
      if (box.dataset.tool === 'slice') {
        const t = field('texto', 'PROGRAMACION', '13ch'), a = field('inicio', '0', '5ch'), b = field('fin', '4', '5ch'), c = field('paso', '', '5ch');
        box.appendChild(out);
        const num = function (v) { return v.trim() === '' ? null : parseInt(v, 10); };
        const upd = function () {
          const A = num(a.value), B = num(b.value), C = num(c.value);
          if ([A, B, C].some(function (v) { return v !== null && isNaN(v); })) { out.textContent = 'Escribe números enteros o deja el campo vacío.'; return; }
          if (C === 0) { out.innerHTML = '<strong>ValueError:</strong> el paso no puede ser 0.'; return; }
          const r = pySlice(Array.from(t.value), A, B, C).join('');
          out.innerHTML = '<code>texto[' + (A === null ? '' : A) + ':' + (B === null ? '' : B) + (C === null ? '' : ':' + C) + ']</code> → <strong>"' + esc(r) + '"</strong>';
        };
        [t, a, b, c].forEach(function (i) { i.addEventListener('input', upd); });
        upd();
      } else {
        const x = field('a', '17', '6ch');
        const lop = el('label', 'tester-f');
        lop.appendChild(el('span', '', 'operador'));
        const sel = el('select');
        ['+', '-', '*', '/', '//', '%', '**'].forEach(function (o) { const op = el('option', '', o); op.value = o; sel.appendChild(op); });
        lop.appendChild(sel);
        box.appendChild(lop);
        const y = field('b', '5', '6ch');
        box.appendChild(out);
        const upd = function () {
          const A = parseFloat(x.value), B = parseFloat(y.value), o = sel.value;
          if (isNaN(A) || isNaN(B)) { out.textContent = 'Escribe dos números.'; return; }
          if ((o === '/' || o === '//' || o === '%') && B === 0) { out.innerHTML = '<strong>ZeroDivisionError:</strong> no se puede dividir entre cero.'; return; }
          let r;
          if (o === '+') r = A + B; else if (o === '-') r = A - B; else if (o === '*') r = A * B;
          else if (o === '/') r = A / B; else if (o === '//') r = Math.floor(A / B);
          else if (o === '%') r = A - B * Math.floor(A / B); else r = Math.pow(A, B);
          let shown = String(Math.round(r * 1e10) / 1e10);
          if (o === '/' && Number.isInteger(r)) shown += '.0';
          out.innerHTML = '<code>' + esc(x.value) + ' ' + o + ' ' + esc(y.value) + '</code> → <strong>' + shown + '</strong>';
        };
        [x, y].forEach(function (i) { i.addEventListener('input', upd); });
        sel.addEventListener('change', upd);
        upd();
      }
    });
  }

  /* =======================================================
     11. INICIO
     ======================================================= */
  function resetProgress() {
    if (!window.confirm('¿Seguro que quieres borrar todo tu progreso, tus respuestas y tu calificación?')) return;
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignorar */ }
    state = defaultState();
    renderExercises();
    renderQuiz();
    updateProgress();
    showSection(0);
  }
  $('#resetBtn').addEventListener('click', resetProgress);

  function init() {
    enhanceStaticCode();
    buildNav();
    renderExercises();
    renderQuiz();
    initDemo();
    initTruth();
    initTesters();
    updateProgress();

    // Sección inicial: la del enlace (#tema-3, #t6-2...) o la última que visitó el estudiante
    let start = Math.min(Math.max(Number(state.current) || 0, 0), sections.length - 1);
    showSection(start, { noScroll: true, noHash: true });
    if (!goToHash(location.hash, true)) {
      showSection(start, { noScroll: true });
    }
    updateScrollBar();
  }

  init();
})();
