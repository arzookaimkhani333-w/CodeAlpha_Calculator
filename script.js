const expressionEl = document.getElementById("expression");
const resultEl = document.getElementById("result");

const OPERATORS = ["+", "−", "×", "÷"];
let expression = "";
let justCalculated = false;

// Last number in the expression, e.g. "12+3.5" -> "3.5"
function lastNumber() {
  return expression.split(/[+−×÷]/).pop();
}

function addValue(value) {
  const last = expression.slice(-1);

  if (OPERATORS.includes(value)) {
    if (expression === "") {
      if (value === "−") expression = "−"; // negative number
    } else if (OPERATORS.includes(last)) {
      // allow 5×−2, otherwise replace the old operator
      if (value === "−" && (last === "×" || last === "÷")) {
        expression += value;
      } else {
        const trimmed = expression.replace(/[+−×÷]+$/, "");
        expression = trimmed === "" ? expression : trimmed + value;
      }
    } else {
      expression += value;
    }
  } else if (value === "%") {
    if (/[\d.]$/.test(expression)) expression += "%";
  } else {
    // digit or decimal point
    if (justCalculated) expression = "";
    if (expression.endsWith("%")) return;
    const number = lastNumber();
    if (value === ".") {
      if (number.includes(".")) return;
      expression += number === "" ? "0." : ".";
    } else if (number === "0") {
      expression = expression.slice(0, -1) + value; // no leading zeros
    } else {
      expression += value;
    }
  }

  justCalculated = false;
  updateDisplay();
}

// Calculates with correct precedence (× ÷ before + −), without eval()
function calculate(input) {
  const tokens = input.match(/\d*\.?\d+(?:e[+-]?\d+)?\.?%*|[+−×÷]/g);
  if (!tokens) return null;

  let i = 0;

  function readNumber() {
    let sign = 1;
    while (tokens[i] === "−") {
      sign = -sign;
      i++;
    }
    const token = tokens[i++];
    let number = parseFloat(token);
    const percents = token.split("%").length - 1;
    number /= 100 ** percents;
    return sign * number;
  }

  function readTerm() {
    let value = readNumber();
    while (tokens[i] === "×" || tokens[i] === "÷") {
      const operator = tokens[i++];
      const next = readNumber();
      value = operator === "×" ? value * next : value / next;
    }
    return value;
  }

  let total = readTerm();
  while (tokens[i] === "+" || tokens[i] === "−") {
    const operator = tokens[i++];
    const next = readTerm();
    total = operator === "+" ? total + next : total - next;
  }
  return total;
}

// Removes floating point errors (0.1 + 0.2 = 0.3)
function format(number) {
  if (!Number.isFinite(number)) return "Cannot divide by zero";
  return String(parseFloat(number.toPrecision(12))).replace(/-/g, "−");
}

function updateDisplay() {
  expressionEl.textContent = expression || "0";

  // Real-time result preview
  const complete = expression.replace(/[+−×÷]+$/, "");
  const hasOperation = /[\d.%][+−×÷]|%/.test(complete);
  resultEl.textContent = hasOperation ? "= " + format(calculate(complete)) : "";
}

function clearAll() {
  expression = "";
  justCalculated = false;
  updateDisplay();
}

function deleteLast() {
  // after "=", backspace clears the whole answer
  if (justCalculated) return clearAll();
  expression = expression.slice(0, -1);
  updateDisplay();
}

function showResult() {
  const complete = expression.replace(/[+−×÷]+$/, "");
  if (complete === "") return;

  const value = calculate(complete);
  const answer = format(value);

  resultEl.textContent = "";
  if (Number.isFinite(value)) {
    expression = answer;
    expressionEl.textContent = answer;
  } else {
    expression = "";
    expressionEl.textContent = answer;
  }
  justCalculated = true;
}

// Button clicks
document.querySelector(".buttons").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  const { action, value } = button.dataset;
  if (action === "clear") clearAll();
  else if (action === "delete") deleteLast();
  else if (action === "equals") showResult();
  else addValue(value);
});

// Keyboard support
const KEY_MAP = { "-": "−", "*": "×", "x": "×", "/": "÷" };

document.addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;

  const key = KEY_MAP[event.key] || event.key;
  let selector;

  if (/^[0-9.%+−×÷]$/.test(key)) selector = `[data-value="${key}"]`;
  else if (key === "Enter" || key === "=") selector = '[data-action="equals"]';
  else if (key === "Backspace") selector = '[data-action="delete"]';
  else if (key === "Escape" || key === "Delete") selector = '[data-action="clear"]';
  else return;

  event.preventDefault(); // stops Enter from re-clicking a focused button
  const button = document.querySelector(selector);
  button.click();
  button.classList.add("pressed");
  setTimeout(() => button.classList.remove("pressed"), 100);
});
