const fs = require("fs");
const path = require("path");
const vm = require("vm");

class FakeElement {
  constructor(selector) {
    this.selector = selector;
    this.value = "";
    this.textContent = "";
    this.innerHTML = "";
    this.children = [];
    this.listeners = {};
  }

  append(child) {
    this.children.push(child);
  }

  addEventListener(eventName, callback) {
    this.listeners[eventName] = callback;
  }
}

class FakeCanvas extends FakeElement {
  constructor(selector) {
    super(selector);
    this.clientWidth = 720;
    this.clientHeight = 280;
  }

  getContext() {
    return fakeContext;
  }
}

const fakeContext = {
  setTransform() {},
  clearRect() {},
  beginPath() {},
  moveTo() {},
  lineTo() {},
  arcTo() {},
  arc() {},
  closePath() {},
  fill() {},
  stroke() {},
  fillText() {},
  measureText(text) {
    return { width: String(text).length * 7 };
  },
  createLinearGradient() {
    return { addColorStop() {} };
  },
  setLineDash() {},
};

const elements = new Map();
const canvasIds = new Set(["#cycleChart", "#forecastChart", "#stageChart", "#ownerChart"]);

function getElement(selector) {
  if (!elements.has(selector)) {
    elements.set(selector, canvasIds.has(selector) ? new FakeCanvas(selector) : new FakeElement(selector));
  }

  return elements.get(selector);
}

const sandbox = {
  console,
  Blob,
  URL,
  Option: function Option(text, value) {
    return { text, value };
  },
  window: {
    devicePixelRatio: 1,
    addEventListener() {},
  },
  document: {
    querySelector: getElement,
    createElement: () => new FakeElement("created"),
  },
};

const appPath = path.join(__dirname, "..", "assets", "app.js");
const appCode = fs.readFileSync(appPath, "utf8");

vm.createContext(sandbox);
vm.runInContext(appCode, sandbox, { filename: appPath });

const requiredSelectors = [
  "#kpiTotalLiability",
  "#kpiForecast30",
  "#kpiNotPosted",
  "#kpiCritical",
  "#criticalTable",
  "#insights",
  "#riskMatrix",
];

const missing = requiredSelectors.filter((selector) => !getElement(selector).textContent && !getElement(selector).innerHTML);

if (missing.length) {
  throw new Error(`Dashboard não preencheu os seletores esperados: ${missing.join(", ")}`);
}

const optionChecks = {
  empresa: getElement("#companyFilter").children.length,
  setor: getElement("#sectorFilter").children.length,
  centroCusto: getElement("#costCenterFilter").children.length,
  responsavel: getElement("#ownerFilter").children.length,
};

if (optionChecks.setor < 5 || optionChecks.centroCusto < 5 || optionChecks.responsavel < 5) {
  throw new Error(`Filtros gerenciais com poucas opções: ${JSON.stringify(optionChecks)}`);
}

console.log("Smoke test aprovado: dashboard inicializou e renderizou os principais blocos.");
