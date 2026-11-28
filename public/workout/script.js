/* ============================================================
   GYM HANDBOOK — AZƏRBAYCAN DİLİNDƏ OFLAYN JAVASCRIPT MÜHƏRRİRİ
   Namig Abdukarimov | 100% Oflayn, LocalStorage dəstəkli
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  initCheckboxes();
  initLocalStorage();
  initPrintButton();
});

/* 1. Məşq Tamamlanma Çekboksları */
function initCheckboxes() {
  const checkboxes = document.querySelectorAll('.ex-checkbox');
  checkboxes.forEach(cb => {
    const id = cb.dataset.id;
    const saved = localStorage.getItem(`gym_checked_${id}`) === 'true';
    if (saved) {
      cb.checked = true;
      const card = cb.closest('.ex-card');
      if (card) card.classList.add('completed');
    }

    cb.addEventListener('change', () => {
      const card = cb.closest('.ex-card');
      if (cb.checked) {
        localStorage.setItem(`gym_checked_${id}`, 'true');
        if (card) card.classList.add('completed');
      } else {
        localStorage.removeItem(`gym_checked_${id}`);
        if (card) card.classList.remove('completed');
      }
    });
  });
}

/* 2. Oflayn Yaddaş (Qeydlər, Set və Çəkilər) */
function initLocalStorage() {
  const inputs = document.querySelectorAll('.table-input, .note-input');
  inputs.forEach(input => {
    const key = `gym_input_${input.dataset.key}`;
    const saved = localStorage.getItem(key);
    if (saved) input.value = saved;

    input.addEventListener('input', () => {
      localStorage.setItem(key, input.value);
    });
  });
}

/* 3. A4 PDF və Çap düyməsi */
function initPrintButton() {
  const printBtns = document.querySelectorAll('.print-pdf-btn');
  printBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      window.print();
    });
  });
}
