(function() {
  const previousEl = document.getElementById('previous');
  const currentEl = document.getElementById('current');
  const historyEl = document.getElementById('history');

  let currentValue = '0';
  let previousValue = '';
  let currentOperator = null; // 'add' | 'subtract' | 'multiply' | 'divide'
  let overwrite = false;
  const historyItems = [];
  const MAX_HISTORY = 10;

  const operatorSymbols = {
    add: '+',
    subtract: '−',
    multiply: '×',
    divide: '÷'
  };

  function formatDisplayValue(valueStr) {
    if (valueStr === 'error') return 'Error';
    if (valueStr === '') return '';
    if (valueStr === '-') return '-';
    if (valueStr.endsWith('.')) return valueStr; // show trailing decimal while typing
    if (valueStr.includes('e')) return valueStr; // scientific notation

    const num = Number(valueStr);
    if (!isFinite(num)) return 'Error';

    const [intPartRaw, decPart] = valueStr.split('.');
    const isNegative = intPartRaw.startsWith('-');
    const intOnly = isNegative ? intPartRaw.slice(1) : intPartRaw;

    // Handle "" or "-" cases gracefully
    const intNum = intOnly === '' ? 0 : Number(intOnly);
    const intFormatted = intNum.toLocaleString('en-US');

    const signed = isNegative ? '-' : '';
    return decPart != null ? `${signed}${intFormatted}.${decPart}` : `${signed}${intFormatted}`;
  }

  function formatResultNumber(num) {
    if (!isFinite(num)) return 'error';
    // Round to avoid floating point artifacts and strip trailing zeros
    return String(Number(num.toFixed(12)));
  }

  function updateDisplay() {
    currentEl.textContent = formatDisplayValue(currentValue);
    const prevText = previousValue && currentOperator ? `${formatDisplayValue(previousValue)} ${operatorSymbols[currentOperator]}` : '';
    previousEl.textContent = prevText;
  }

  function updateHistoryUI() {
    historyEl.innerHTML = '';
    if (historyItems.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'history-item';
      empty.textContent = 'No history yet';
      historyEl.appendChild(empty);
      return;
    }
    for (let i = historyItems.length - 1; i >= 0; i--) {
      const div = document.createElement('div');
      div.className = 'history-item';
      div.textContent = historyItems[i];
      historyEl.appendChild(div);
    }
  }

  function clearAll() {
    currentValue = '0';
    previousValue = '';
    currentOperator = null;
    overwrite = false;
    updateDisplay();
  }

  function deleteLast() {
    if (overwrite) {
      currentValue = '0';
      overwrite = false;
      updateDisplay();
      return;
    }
    if (currentValue === 'error') {
      clearAll();
      return;
    }
    if (currentValue.length <= 1 || (currentValue.length === 2 && currentValue.startsWith('-'))) {
      currentValue = '0';
    } else {
      currentValue = currentValue.slice(0, -1);
    }
    updateDisplay();
  }

  function appendDigit(digit) {
    if (overwrite || currentValue === 'error') {
      currentValue = digit;
      overwrite = false;
      updateDisplay();
      return;
    }

    if (currentValue === '0') {
      currentValue = digit;
    } else {
      currentValue += digit;
    }
    updateDisplay();
  }

  function appendDecimal() {
    if (overwrite || currentValue === 'error') {
      currentValue = '0.';
      overwrite = false;
      updateDisplay();
      return;
    }
    if (!currentValue.includes('.')) {
      currentValue += '.';
      updateDisplay();
    }
  }

  function setOperator(op) {
    if (currentValue === 'error') return;

    if (previousValue && currentOperator && !overwrite) {
      compute();
    }

    previousValue = currentValue;
    currentOperator = op;
    overwrite = true; // next number replaces current
    updateDisplay();
  }

  function negate() {
    if (currentValue === 'error') return;
    if (currentValue === '0') return;
    if (currentValue.startsWith('-')) {
      currentValue = currentValue.slice(1);
    } else {
      currentValue = '-' + currentValue;
    }
    updateDisplay();
  }

  function compute() {
    if (!previousValue || !currentOperator) return;

    const a = parseFloat(previousValue);
    const b = parseFloat(currentValue);

    let result;
    switch (currentOperator) {
      case 'add':
        result = a + b;
        break;
      case 'subtract':
        result = a - b;
        break;
      case 'multiply':
        result = a * b;
        break;
      case 'divide':
        if (b === 0) {
          currentValue = 'error';
          previousValue = '';
          currentOperator = null;
          overwrite = true;
          updateDisplay();
          return;
        }
        result = a / b;
        break;
      default:
        return;
    }

    const resultStr = formatResultNumber(result);

    const expression = `${formatDisplayValue(String(a))} ${operatorSymbols[currentOperator]} ${formatDisplayValue(String(b))} = ${formatDisplayValue(resultStr)}`;
    historyItems.push(expression);
    if (historyItems.length > MAX_HISTORY) historyItems.shift();
    updateHistoryUI();

    currentValue = resultStr;
    previousValue = '';
    currentOperator = null;
    overwrite = true; // next number starts a new entry
    updateDisplay();
  }

  function handleButtonPressAnimation(btn) {
    btn.classList.add('is-pressed');
    setTimeout(() => btn.classList.remove('is-pressed'), 120);
  }

  // Event listeners for buttons
  document.querySelectorAll('[data-number]').forEach(btn => {
    btn.addEventListener('click', () => {
      handleButtonPressAnimation(btn);
      appendDigit(btn.dataset.number);
    });
  });

  const decimalBtn = document.querySelector('[data-decimal]');
  if (decimalBtn) {
    decimalBtn.addEventListener('click', () => {
      handleButtonPressAnimation(decimalBtn);
      appendDecimal();
    });
  }

  document.querySelectorAll('[data-action]').forEach(btn => {
    btn.addEventListener('click', () => {
      handleButtonPressAnimation(btn);
      const action = btn.dataset.action;
      switch (action) {
        case 'clear':
          clearAll();
          break;
        case 'delete':
          deleteLast();
          break;
        case 'negate':
          negate();
          break;
        case 'add':
        case 'subtract':
        case 'multiply':
        case 'divide':
          setOperator(action);
          break;
        case 'equals':
          compute();
          break;
      }
    });
  });

  // Optional: keyboard support for convenience
  window.addEventListener('keydown', (e) => {
    const key = e.key;
    if (/^[0-9]$/.test(key)) {
      appendDigit(key);
      return;
    }
    if (key === '.') { appendDecimal(); return; }
    if (key === '+' || key === '-') {
      setOperator(key === '+' ? 'add' : 'subtract');
      return;
    }
    if (key === '*' || key === 'x' || key === 'X') { setOperator('multiply'); return; }
    if (key === '/') { setOperator('divide'); return; }
    if (key === 'Enter' || key === '=') { e.preventDefault(); compute(); return; }
    if (key === 'Backspace') { deleteLast(); return; }
    if (key === 'Escape') { clearAll(); return; }
  });

  // Initialize
  updateDisplay();
  updateHistoryUI();
})();