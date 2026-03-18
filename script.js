const data = window.APP_DATA;
let currentVariant = data.order[0];
let currentMode = 'questions';

const variantGrid = document.getElementById('variantGrid');
const modeGrid = document.getElementById('modeGrid');
const app = document.getElementById('app');
const statusText = document.getElementById('statusText');

const modal = document.getElementById('questionModal');
const modalContent = document.getElementById('modalContent');
const modalTitle = document.getElementById('modalTitle');
const modalAnswerBtn = document.getElementById('modalAnswerBtn');
const modalAnswerBox = document.getElementById('modalAnswerBox');
const modalBackBtn = document.getElementById('modalBackBtn');

let activeQuestionId = null;

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

function makeButton(label, active, extraClass, onClick) {
  const btn = el('button', `tab-btn ${extraClass || ''} ${active ? 'active' : ''}`.trim(), label);
  btn.type = 'button';
  btn.addEventListener('click', onClick);
  return btn;
}

function buildImageStack(paths, compact = false) {
  const stack = el('div', `image-stack${compact ? ' compact' : ''}`);
  paths.forEach((path) => {
    const frame = el('div', 'frame');
    const img = document.createElement('img');
    img.loading = 'lazy';
    img.src = path;
    frame.appendChild(img);
    stack.appendChild(frame);
  });
  return stack;
}

function getQuestionSectionKey(qid) {
  if (qid.startsWith('36.')) return '36';
  if (qid.startsWith('37.')) return '37';
  if (qid.startsWith('38.')) return '38';
  return '1-35';
}

function getSectionTitle(sectionKey) {
  if (sectionKey === '36') return 'დავალება 36';
  if (sectionKey === '37') return 'დავალება 37';
  if (sectionKey === '38') return 'დავალება 38';
  return 'დავალებები 1-35';
}

function renderToolbar() {
  variantGrid.innerHTML = '';
  data.order.forEach((roman) => {
    variantGrid.appendChild(
      makeButton(`ვარიანტი ${roman}`, currentVariant === roman, '', () => {
        currentVariant = roman;
        closeModal();
        renderAll();
      })
    );
  });

  modeGrid.innerHTML = '';
  modeGrid.appendChild(
    makeButton('შეკითხვები', currentMode === 'questions', '', () => {
      currentMode = 'questions';
      closeModal();
      renderAll();
    })
  );
  modeGrid.appendChild(
    makeButton('პასუხები', currentMode === 'answers', 'answers-highlight', () => {
      currentMode = 'answers';
      closeModal();
      renderAll();
    })
  );
}

function buildQuestionCard(qid) {
  const card = el('article', 'question-card');
  const head = el('div', 'question-head');
  head.appendChild(el('div', 'question-number', `კითხვა ${qid}`));
  card.appendChild(head);

  const body = el('div', 'question-body');
  body.appendChild(el('div', 'question-hint', 'დააჭირეთ კითხვის სანახავად.'));

  const actions = el('div', 'actions');
  const openBtn = el('button', 'primary-btn', 'კითხვის ნახვა');
  openBtn.type = 'button';
  openBtn.addEventListener('click', () => openQuestionModal(qid));
  actions.appendChild(openBtn);
  body.appendChild(actions);

  card.appendChild(body);
  return card;
}

function renderQuestions() {
  const variant = data.variants[currentVariant];
  app.innerHTML = '';

  const sections = [
    { key: '1-35', title: 'დავალებები 1-35', qids: data.questionOrder.filter((q) => !q.includes('.')) },
    { key: '36', title: 'დავალება 36', qids: data.questionOrder.filter((q) => q.startsWith('36.')) },
    { key: '37', title: 'დავალება 37', qids: data.questionOrder.filter((q) => q.startsWith('37.')) },
    { key: '38', title: 'დავალება 38', qids: data.questionOrder.filter((q) => q.startsWith('38.')) },
  ];

  sections.forEach((section) => {
    const card = el('section', 'section-card');
    card.appendChild(el('h2', '', section.title));

    if (section.key !== '1-35') {
      card.appendChild(el('div', 'section-note', 'ამ ბლოკის კითხვები გახსნისას აჩვენებს ფაილში არსებულ შესაბამის მასალასაც.'));
    }

    const grid = el('div', 'questions-grid');
    section.qids.forEach((qid) => grid.appendChild(buildQuestionCard(qid)));
    card.appendChild(grid);
    app.appendChild(card);
  });
}

function renderAnswers() {
  const variant = data.variants[currentVariant];
  app.innerHTML = '';
  const card = el('section', 'section-card');
  card.appendChild(el('h2', '', `${variant.title} — პასუხები`));
  card.appendChild(el('div', 'section-note', 'როგორც PDF-შია მოცემული'));
  card.appendChild(buildImageStack(variant.answer_pages));
  app.appendChild(card);
}

function openQuestionModal(qid) {
  const variant = data.variants[currentVariant];
  const question = variant.questions[qid];
  const sectionKey = getQuestionSectionKey(qid);
  const contexts = variant.contexts[sectionKey] || [];

  activeQuestionId = qid;
  modalTitle.textContent = `${variant.title} • ${getSectionTitle(sectionKey)} • კითხვა ${qid}`;
  modalContent.innerHTML = '';
  modalAnswerBox.innerHTML = '';
  modalAnswerBox.classList.remove('open');
  modalAnswerBtn.textContent = 'პასუხის ნახვა';

  if (contexts.length) {
    const contextBlock = el('section', 'modal-block');
    contextBlock.appendChild(el('div', 'modal-label', 'ფაილში არსებული შესაბამისი ნაწილი'));
    contextBlock.appendChild(buildImageStack(contexts));
    modalContent.appendChild(contextBlock);
  }

  const questionBlock = el('section', 'modal-block');
  questionBlock.appendChild(el('div', 'modal-label', `კითხვა ${qid}`));
  if (question?.parts?.length) {
    questionBlock.appendChild(buildImageStack(question.parts));
  } else {
    questionBlock.appendChild(el('div', 'empty', 'ამ კითხვის სურათი არ მოიძებნა.'));
  }
  modalContent.appendChild(questionBlock);

  if (question?.answer_text) {
    modalAnswerBox.appendChild(el('div', 'answer-badge', 'ფაილში მოცემული პასუხი'));
    modalAnswerBox.appendChild(el('pre', 'answer-text', question.answer_text));
  } else {
    modalAnswerBox.appendChild(el('div', 'empty', 'პასუხის ტექსტი ვერ მოიძებნა.'));
  }

  document.body.classList.add('modal-open');
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  modalContent.scrollTop = 0;
}

function closeModal() {
  activeQuestionId = null;
  document.body.classList.remove('modal-open');
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
}

modalAnswerBtn.addEventListener('click', () => {
  const isOpen = modalAnswerBox.classList.toggle('open');
  modalAnswerBtn.textContent = isOpen ? 'პასუხის დამალვა' : 'პასუხის ნახვა';
});

modalBackBtn.addEventListener('click', closeModal);

modal.addEventListener('click', (event) => {
  if (event.target === modal) closeModal();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && modal.classList.contains('open')) {
    closeModal();
  }
});

function renderAll() {
  renderToolbar();
  statusText.textContent = `${data.variants[currentVariant].title} • ${currentMode === 'questions' ? 'შეკითხვები' : 'პასუხები'}`;
  if (currentMode === 'questions') renderQuestions();
  else renderAnswers();
}

renderAll();
