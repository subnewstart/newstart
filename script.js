// ==========================================
// 1. PWA РЕГИСТРАЦИЯ
// ==========================================
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(console.log));
}

// ==========================================
// ГЛОБАЛЬНЫЕ ФУНКЦИИ
// ==========================================
window.closeSearch = () => document.getElementById('search-modal')?.classList.remove('active');
window.toggleA11yClass = (cls) => document.body.classList.toggle(cls);
window.resetA11y = () => document.body.classList.remove('text-lg', 'high-contrast');
window.closeGalleryModal = () => document.getElementById('galleryModal')?.classList.remove('active');

window.maskDate = function(input) {
  let value = input.value.replace(/\D/g, '');
  if (value.length > 8) value = value.slice(0, 8);
  let formatted = '';
  if (value.length > 0) formatted += value.slice(0, 2);
  if (value.length > 2) formatted += '.' + value.slice(2, 4);
  if (value.length > 4) formatted += '.' + value.slice(4, 8);
  input.value = formatted;
};

window.launchConfetti = function() {
  const colors = ['#4263eb', '#7857ec', '#55d6c2', '#ffd93d', '#ff6b6b'];
  for (let i = 0; i < 60; i++) {
    const c = document.createElement('div');
    c.style.cssText = `position:fixed;top:-10px;left:${Math.random()*100}vw;width:10px;height:10px;background:${colors[Math.floor(Math.random()*colors.length)]};border-radius:${Math.random()>0.5?'50%':'0'};z-index:9999;pointer-events:none;animation:confettiFall ${2+Math.random()*2}s linear forwards;`;
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 4000);
  }
};

document.addEventListener("DOMContentLoaded", function () {
  
  // --- 1. ТЕМНАЯ ТЕМА ---
  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    if (localStorage.getItem('theme') === 'dark') { document.body.classList.add('dark-theme'); themeToggle.textContent = '☀️'; }
    themeToggle.addEventListener('click', () => {
      const isDark = document.body.classList.toggle('dark-theme');
      themeToggle.textContent = isDark ? '☀️' : '🌙';
      localStorage.setItem('theme', isDark ? 'dark' : 'light');
    });
  }

  // --- 2. ДИНАМИЧЕСКОЕ ПРИВЕТСТВИЕ ---
  const greetingEl = document.getElementById('dynamic-greeting');
  if (greetingEl) {
    const hour = new Date().getHours();
    let greeting = "Добрый день!";
    if (hour < 6) greeting = "Доброй ночи!";
    else if (hour < 12) greeting = "Доброе утро!";
    else if (hour < 18) greeting = "Добрый день!";
    else greeting = "Добрый вечер!";
    greetingEl.textContent = `${greeting} Информационные технологии · Образование`;
  }

  // --- 3. 3D НАКЛОН (Vanilla Tilt) ---
  if (window.VanillaTilt) {
    VanillaTilt.init(document.querySelectorAll(".case-card"), {
      max: 15, speed: 400, glare: true, "max-glare": 0.2, scale: 1.05
    });
  }

  // --- 4. ВИДЖЕТ ДОСТУПНОСТИ ---
  const a11yToggle = document.getElementById('a11y-toggle');
  const a11yPanel = document.getElementById('a11y-panel');
  if (a11yToggle) {
    a11yToggle.addEventListener('click', () => a11yPanel.classList.toggle('active'));
    document.addEventListener('click', (e) => {
      if (!a11yToggle.contains(e.target) && !a11yPanel.contains(e.target)) a11yPanel.classList.remove('active');
    });
  }

  // --- 5. ПОИСК (Ctrl+K) ---
  const searchTrigger = document.getElementById('search-trigger');
  const searchModal = document.getElementById('search-modal');
  const searchInput = document.getElementById('global-search-input');
  const searchResults = document.getElementById('search-results');
  const searchData = [
    { title: "О преподавателе", desc: "Биография и подход к обучению", link: "#about" },
    { title: "Достижения", desc: "Таймлайн карьеры и чемпионаты", link: "#timeline" },
    { title: "Инструменты", desc: "Полезные сервисы", link: "#tools" },
    { title: "Кейсы", desc: "Успешные проекты студентов", link: "#cases" },
    { title: "Квиз", desc: "Проверить знания по IT", link: "#quiz" },
    { title: "Записаться", desc: "Онлайн-запись на консультацию", link: "#booking" },
    { title: "Связаться", desc: "Обратная связь", link: "#contact" }
  ];

  function openSearch() { searchModal.classList.add('active'); searchInput.focus(); renderSearchResults(searchData); }
  function renderSearchResults(data) {
    searchResults.innerHTML = data.map(item => `<a href="${item.link}" class="search-item" onclick="closeSearch()"><h4>${item.title}</h4><p>${item.desc}</p></a>`).join('');
    if (data.length === 0) searchResults.innerHTML = `<p style="padding:15px;color:#6e7b92;">Ничего не найдено</p>`;
  }

  if (searchTrigger) searchTrigger.addEventListener('click', openSearch);
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); openSearch(); }
    if (e.key === 'Escape') { window.closeSearch(); }
  });
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      const val = e.target.value.toLowerCase();
      renderSearchResults(searchData.filter(item => item.title.toLowerCase().includes(val) || item.desc.toLowerCase().includes(val)));
    });
  }

  // --- 6. ПАСХАЛКА (Матрица) ---
  let logoClicks = 0;
  const brandLogo = document.getElementById('brand-logo');
  const matrixCanvas = document.getElementById('matrix-canvas');
  
  if (brandLogo && matrixCanvas) {
    brandLogo.addEventListener('click', () => {
      logoClicks++;
      if (logoClicks >= 5) { logoClicks = 0; runMatrix(); }
    });
  }

  function runMatrix() {
    matrixCanvas.style.display = 'block';
    const ctx = matrixCanvas.getContext('2d');
    matrixCanvas.width = window.innerWidth;
    matrixCanvas.height = window.innerHeight;
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%^&*";
    const fontSize = 16;
    const columns = matrixCanvas.width / fontSize;
    const drops = Array(Math.floor(columns)).fill(1);

    const interval = setInterval(() => {
      ctx.fillStyle = "rgba(0, 0, 0, 0.05)";
      ctx.fillRect(0, 0, matrixCanvas.width, matrixCanvas.height);
      ctx.fillStyle = "#0F0";
      ctx.font = fontSize + "px monospace";
      for (let i = 0; i < drops.length; i++) {
        const text = letters[Math.floor(Math.random() * letters.length)];
        ctx.fillText(text, i * fontSize, drops[i] * fontSize);
        if (drops[i] * fontSize > matrixCanvas.height && Math.random() > 0.975) drops[i] = 0;
        drops[i]++;
      }
    }, 33);

    setTimeout(() => {
      clearInterval(interval);
      matrixCanvas.style.display = 'none';
      ctx.clearRect(0,0,matrixCanvas.width, matrixCanvas.height);
    }, 5000);
  }

  // --- 7. КВИЗ (IQ200 VERSION) ---
  const quizContainer = document.getElementById('quiz-container');
  if (quizContainer) {
    const quizData = [
      { q: "Какой тег используется для создания гиперссылки?", o: ["&lt;link&gt;", "&lt;a&gt;", "&lt;href&gt;"], a: 1 },
      { q: "Что означает SQL?", o: ["Structured Query Language", "Simple Question Logic", "System Quality"], a: 0 },
      { q: "Какой язык используется для стилизации сайтов?", o: ["HTML", "Python", "CSS"], a: 2 },
      { q: "Что из перечисленного является фреймворком JavaScript?", o: ["React", "Django", "Laravel"], a: 0 },
      { q: "Какой протокол обеспечивает безопасную передачу данных в интернете?", o: ["HTTP", "FTP", "HTTPS"], a: 2 }
    ];
    
    let currentQ = 0;
    let score = 0;

    function renderQuiz() {
      const item = quizData[currentQ];
      const progressPercent = ((currentQ) / quizData.length) * 100;
      
      quizContainer.innerHTML = `
        <div class="quiz-header">
          <span>Вопрос ${currentQ + 1} из ${quizData.length}</span>
          <span>Правильно: ${score}</span>
        </div>
        <div class="quiz-progress">
          <div class="quiz-progress-bar" style="width: ${progressPercent}%"></div>
        </div>
        <div class="quiz-question">${item.q}</div>
        <div class="quiz-options" id="quiz-options-list">
          ${item.o.map((opt, i) => `<button class="quiz-option" onclick="window.checkAnswer(${i})">${opt}</button>`).join('')}
        </div>
      `;
    }

    window.checkAnswer = (idx) => {
      const options = document.querySelectorAll('.quiz-option');
      const isCorrect = idx === quizData[currentQ].a;
      
      options.forEach(opt => opt.classList.add('disabled'));

      if (isCorrect) {
        options[idx].classList.add('correct');
        score++;
      } else {
        options[idx].classList.add('wrong');
        options[quizData[currentQ].a].classList.add('correct');
      }

      setTimeout(() => {
        currentQ++;
        if (currentQ < quizData.length) {
          renderQuiz();
        } else {
          showResult();
        }
      }, 1200);
    };

    function showResult() {
      const percentage = Math.round((score / quizData.length) * 100);
      let title = "";
      let message = "";
      
      if (percentage === 100) {
        title = "🏆 IT-БОГ!";
        message = "Идеальный результат! Вы знаете всё.";
        if (window.launchConfetti) window.launchConfetti();
      } else if (percentage >= 80) {
        title = "🚀 Отличный результат!";
        message = "Вы очень хорошо разбираетесь в IT.";
        if (window.launchConfetti) window.launchConfetti();
      } else if (percentage >= 50) {
        title = "📚 Хорошее начало!";
        message = "Неплохо, но есть куда расти.";
      } else {
        title = "💻 Новичок";
        message = "Не расстраивайтесь, всё только начинается!";
      }

      quizContainer.innerHTML = `
        <div class="quiz-result">
          <h3>${title}</h3>
          <div class="quiz-score">${percentage}%</div>
          <p>Вы ответили правильно на ${score} из ${quizData.length} вопросов.<br>${message}</p>
          <button class="button" onclick="window.restartQuiz()">Пройти заново <i class="fa-solid fa-rotate-right"></i></button>
        </div>
      `;
    }

    window.restartQuiz = () => {
      currentQ = 0;
      score = 0;
      renderQuiz();
    };

    renderQuiz();
  }

  // --- 8. ЗАПИСЬ НА КОНСУЛЬТАЦИЮ ---
  const bookingForm = document.getElementById('booking-form');
  if (bookingForm) {
    bookingForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const data = {
        name: document.getElementById('book-name').value,
        email: document.getElementById('book-email').value,
        date: document.getElementById('book-date').value
      };
      
      try {
        const res = await fetch('/api/book', { 
          method: 'POST', 
          headers: {'Content-Type': 'application/json'}, 
          body: JSON.stringify(data) 
        });
        
        if (res.ok) {
          window.launchConfetti();
          bookingForm.innerHTML = `<h3 style="color:#148365;text-align:center;padding:20px 0;">✅ Заявка принята!<br><span style="font-size:1rem;color:#6e7b92;font-weight:normal;">Ждите подтверждения на почту.</span></h3>`;
        } else {
          alert('Ошибка записи');
        }
      } catch { 
        alert('Ошибка сервера'); 
      }
    });
  }

  // --- 9. ОСТАЛЬНОЙ ФУНКЦИОНАЛ ---
  const menuButton = document.querySelector(".menu-toggle");
  const navigation = document.querySelector(".nav");
  if (menuButton && navigation) {
    menuButton.addEventListener("click", () => {
      const isOpen = navigation.classList.toggle("is-open");
      const icon = menuButton.querySelector("i");
      if (icon) { icon.classList.toggle("fa-bars", !isOpen); icon.classList.toggle("fa-xmark", isOpen); }
    });
  }

  const courseButtons = document.querySelectorAll(".course-trigger");
  courseButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      const card = btn.closest(".course-card");
      const isOpen = card.getAttribute("aria-expanded") === "true";
      card.setAttribute("aria-expanded", String(!isOpen));
      btn.setAttribute("aria-expanded", String(!isOpen));
    });
  });

  const caseCards = document.querySelectorAll('.case-card');
  const galleryModal = document.getElementById('galleryModal');
  if (galleryModal) {
    caseCards.forEach(card => {
      card.addEventListener('click', () => {
        document.getElementById('modalIcon').innerHTML = `<i class="${card.dataset.icon}"></i>`;
        document.getElementById('modalTitle').textContent = card.dataset.title;
        document.getElementById('modalText').textContent = card.dataset.desc;
        document.getElementById('modalTech').textContent = `Стек: ${card.dataset.tech}`;
        galleryModal.classList.add('active');
      });
    });
    galleryModal.addEventListener('click', (e) => { if (e.target === galleryModal) window.closeGalleryModal(); });
  }

  const contactForm = document.querySelector("#contact-form");
  if (contactForm) {
    const inputs = contactForm.querySelectorAll('input, textarea');
    inputs.forEach(input => {
      const saved = localStorage.getItem(`draft_${input.id}`);
      if (saved) input.value = saved;
      input.addEventListener('input', () => localStorage.setItem(`draft_${input.id}`, input.value));
    });

    contactForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      if (!contactForm.checkValidity()) { contactForm.reportValidity(); return; }
      const formData = { name: document.getElementById('name').value, email: document.getElementById('email').value, message: document.getElementById('message').value };
      try {
        const response = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(formData) });
        const result = await response.json();
        if (result.success) {
          inputs.forEach(input => localStorage.removeItem(`draft_${input.id}`));
          window.location.href = '/thanks.html'; 
        } else alert('Ошибка: ' + (result.error || 'Не удалось отправить'));
      } catch { alert('Ошибка сервера.'); }
    });
  }

  const scrollBtn = document.getElementById('scrollTopBtn');
  if (scrollBtn) {
    window.addEventListener('scroll', () => scrollBtn.style.display = window.scrollY > 400 ? 'block' : 'none');
    scrollBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  // --- 10. ЧАТ-БОТ + ГОЛОСОВОЙ ВВОД ---
  const chatToggle = document.getElementById('chat-toggle');
  const chatWindow = document.getElementById('chat-window');
  const chatClose = document.getElementById('chat-close');
  const chatForm = document.getElementById('chat-form');
  const chatInput = document.getElementById('chat-input');
  const chatMessages = document.getElementById('chat-messages');
  const voiceBtn = document.getElementById('voice-btn');

  if (chatToggle) {
    chatToggle.addEventListener('click', () => chatWindow.style.display = chatWindow.style.display === 'none' ? 'flex' : 'none');
    chatClose.addEventListener('click', () => chatWindow.style.display = 'none');

    if (voiceBtn && 'webkitSpeechRecognition' in window) {
      const recognition = new webkitSpeechRecognition();
      recognition.lang = 'ru-RU';
      recognition.onstart = () => voiceBtn.style.color = '#ff4757';
      recognition.onend = () => voiceBtn.style.color = '';
      recognition.onresult = (e) => { chatInput.value = e.results[0][0].transcript; chatInput.focus(); };
      voiceBtn.addEventListener('click', () => recognition.start());
    } else if (voiceBtn) { voiceBtn.style.display = 'none'; }

    function addMessage(text, sender) {
      const msg = document.createElement('div');
      msg.className = `chat-msg ${sender}`;
      msg.innerHTML = text;
      chatMessages.appendChild(msg);
      chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function getBotResponse(text) {
      const lower = text.toLowerCase();
      if (lower.includes('запис') || lower.includes('консультац')) return "Вы можете записаться на консультацию в разделе «Запись» чуть выше!";
      if (lower.includes('дисциплин') || lower.includes('предмет')) return "Я преподаю: Разработку ИС (ПМ.05), Базы данных и Веб-разработку. Подробнее в разделе «Дисциплины».";
      if (lower.includes('практик')) return "Практика по ПМ.05 включает создание реальных проектов от ТЗ до защиты.";
      if (lower.includes('чемпионат') || lower.includes('профессионал')) return "Да, я готовлю студентов к «Профессионалам» и «Робофесту».";
      if (lower.includes('привет') || lower.includes('здравств')) return "Здравствуйте! Рада вас видеть. Задайте вопрос.";
      return "Я не знаю точного ответа. Напишите в <a href='#contact' style='color:#4263eb;' onclick='document.getElementById(\"chat-window\").style.display=\"none\"'>форму обратной связи</a>!";
    }

    chatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!chatInput.value.trim()) return;
      addMessage(chatInput.value, 'user');
      const userText = chatInput.value;
      chatInput.value = '';
      setTimeout(() => addMessage(getBotResponse(userText), 'bot'), 600);
    });

    document.querySelectorAll('.chat-quick-replies button').forEach(btn => {
      btn.addEventListener('click', () => {
        addMessage(btn.dataset.question, 'user');
        setTimeout(() => addMessage(getBotResponse(btn.dataset.question), 'bot'), 600);
      });
    });
  }
});