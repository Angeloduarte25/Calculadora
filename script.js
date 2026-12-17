"use strict";

// Estado da calculadora
let current = "0";
let previous = null;
let operator = null;
let waiting = false;
let expression = "";

// Elementos da interface
const result = document.getElementById("result");
const expressionDisplay = document.getElementById("expression");
const historyList = document.getElementById("history-list");
const themeButton = document.getElementById("theme");

// Armazenamento local
function loadStorage(key, fallback) {
    try {
        return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
        return fallback;
    }
}

function saveStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch {
        // A calculadora continua funcionando sem armazenamento.
    }
}

let history = loadStorage("duarte-history", []);

if (!Array.isArray(history)) {
    history = [];
}

// Formatação visual
function format(value) {
    return String(value).replace(".", ",");
}

function symbol(value) {
    return { "*": "×", "/": "÷", "-": "−", "+": "+" }[value];
}

function updateDisplay() {
    result.textContent = format(current);
    expressionDisplay.textContent = expression;
}

// Operações matemáticas sem eval()
function calculate(a, b, op) {
    switch (op) {
        case "+": return a + b;
        case "-": return a - b;
        case "*": return a * b;
        case "/":
            if (b === 0) throw new Error("Divisão por zero");
            return a / b;
        default: return b;
    }
}

function normalize(value) {
    if (!Number.isFinite(value)) {
        throw new Error("Resultado inválido");
    }

    return String(Number(value.toPrecision(12)));
}

// Limpar calculadora
function reset() {
    current = "0";
    previous = null;
    operator = null;
    waiting = false;
    expression = "";
}

// Inserir números
function inputNumber(number) {
    if (waiting || current === "Erro") {
        current = "0";
        waiting = false;

        if (!operator) expression = "";
    }

    if (number === ".") {
        if (!current.includes(".")) current += ".";
        return;
    }

    if (current.length >= 16) return;

    current = current === "0"
        ? number
        : current + number;
}

// Selecionar operação
function selectOperator(nextOperator) {
    if (current === "Erro") return;

    if (operator && !waiting) {
        current = normalize(
            calculate(previous, Number(current), operator)
        );
    }

    previous = Number(current);
    operator = nextOperator;
    waiting = true;

    expression = format(previous) + " " + symbol(operator);
}

// Histórico
function renderHistory() {
    historyList.replaceChildren();

    if (history.length === 0) {
        const li = document.createElement("li");
        li.textContent = "Nenhum cálculo realizado.";
        historyList.appendChild(li);
        return;
    }

    history.forEach(item => {
        const li = document.createElement("li");
        li.textContent = String(item);
        historyList.appendChild(li);
    });
}

// Exibir resultado
function equals() {
    if (operator === null || waiting) return;

    const a = previous;
    const b = Number(current);

    const answer = normalize(calculate(a, b, operator));

    expression = `${format(a)} ${symbol(operator)} ${format(b)} =`;
    current = answer;

    history.unshift(`${expression} ${format(answer)}`);
    history = history.slice(0, 20);

    saveStorage("duarte-history", history);
    renderHistory();

    previous = null;
    operator = null;
    waiting = true;
}

// Processamento dos comandos
function handleKey(key) {
    try {
        if (/^[0-9.]$/.test(key)) {
            inputNumber(key);

        } else if (["+", "-", "*", "/"].includes(key)) {
            selectOperator(key);

        } else if (key === "=") {
            equals();

        } else if (key === "AC") {
            reset();

        } else if (key === "back") {
            if (!waiting && current !== "Erro") {
                current = current.slice(0, -1);

                if (!current || current === "-") {
                    current = "0";
                }
            }

        } else if (key === "%") {
            if (current !== "Erro" && !(operator && waiting)) {
                current = normalize(Number(current) / 100);
            }

        } else if (key === "sign") {
            if (current !== "Erro" && !(operator && waiting)) {
                current = normalize(-Number(current));
            }
        }

    } catch (error) {
        reset();
        current = "Erro";
        expression = error.message;
        waiting = true;
    }

    updateDisplay();
}

// Eventos dos botões
document.querySelectorAll("[data-key]").forEach(button => {
    button.addEventListener("click", () => {
        handleKey(button.dataset.key);
    });
});

// Suporte ao teclado
document.addEventListener("keydown", event => {
    if (event.ctrlKey || event.altKey || event.metaKey) return;

    const keys = {
        Enter: "=",
        Escape: "AC",
        Backspace: "back",
        Delete: "AC",
        ",": "."
    };

    const key = keys[event.key] || event.key;

    if (/^[0-9.+\-*/=%]$/.test(key) ||
        ["AC", "back"].includes(key)) {

        if (event.key === "Enter" &&
            document.activeElement.tagName === "BUTTON") {
            return;
        }

        event.preventDefault();
        handleKey(key);
    }
});

// Limpar histórico
document.getElementById("clear-history")
    .addEventListener("click", () => {
        history = [];
        saveStorage("duarte-history", history);
        renderHistory();
    });

// Tema claro e escuro
function applyTheme(light) {
    document.body.classList.toggle("light", light);
    themeButton.textContent = light ? "☾" : "☀";
    themeButton.setAttribute("aria-pressed", String(light));
    saveStorage("duarte-theme", light);
}

themeButton.addEventListener("click", () => {
    applyTheme(!document.body.classList.contains("light"));
});

applyTheme(loadStorage("duarte-theme", false) === true);

renderHistory();
updateDisplay();
