// Leyenda de bloques:
// 0 = Pasto libre | 1 = Bedrock (Indestructible) | 2 = Roca (Se rompe con agente.picar()) | 3 = Lava | 4 = Diamante
// Direcciones: 0 = Norte (Arriba), 1 = Este (Derecha), 2 = Sur (Abajo), 3 = Oeste (Izquierda)

const levels = [
    {
        mission: "Nivel 1 (Secuencias): Haz que el Agente avance 3 pasos hacia la derecha hasta el diamante.",
        hint: "Usa tres veces el comando:\nagente.avanzar()",
        starterCode: "# Escribe 3 veces agente.avanzar()\nagente.avanzar()\n",
        start: { r: 3, c: 1, dir: 1 },
        rows: [
            "1111111",
            "1000001",
            "1000001",
            "1000401",
            "1000001",
            "1000001",
            "1111111"
        ]
    },
    {
        mission: "Nivel 2 (Ciclos for): Usa un ciclo 'for i in range(4):' para cruzar el puente sin caer a la lava.",
        hint: "Recuerda la indentación (4 espacios) dentro del ciclo:\nfor i in range(4):\n    agente.avanzar()",
        starterCode: "# Usa un ciclo for para avanzar 4 bloques\nfor i in range(4):\n    ",
        start: { r: 3, c: 1, dir: 1 },
        rows: [
            "1111111",
            "1333331",
            "1333331",
            "1000041",
            "1333331",
            "1333331",
            "1111111"
        ]
    },
    {
        mission: "Nivel 3 (Giros y Minería): Esquiva la lava, rompe la roca con agente.picar() y toma el diamante.",
        hint: "Avanza 2 pasos, gira a la derecha, avanza 2 pasos, usa agente.picar() y avanza.",
        starterCode: "# Combina avanzar(), girar_derecha() y picar()\nfor i in range(2):\n    agente.avanzar()\n",
        start: { r: 2, c: 1, dir: 1 },
        rows: [
            "1111111",
            "1000331",
            "1000331",
            "1330331",
            "1332331",
            "1334331",
            "1111111"
        ]
    },
    {
        mission: "Nivel 4 (Desafío Final): Mina el túnel de rocas usando un ciclo for y recoge el diamante.",
        hint: "Dentro de 'for i in range(3):' pon primero agente.picar() y luego agente.avanzar().",
        starterCode: "# Mina 3 rocas seguidas usando un ciclo\n",
        start: { r: 3, c: 1, dir: 1 },
        rows: [
            "1111111",
            "1111111",
            "1111111",
            "1022241",
            "1111111",
            "1111111",
            "1111111"
        ]
    }
];

let currentLevel = 0;
let grid = [];
let agent = { r: 0, c: 0, dir: 1 };
let diamonds = 0;
let isRunning = false;

const mcGridEl = document.getElementById("mc-grid");
const levelNumEl = document.getElementById("level-num");
const diamondsEl = document.getElementById("diamonds-count");
const missionBoxEl = document.getElementById("mission-box");
const consoleEl = document.getElementById("console-output");
const codeEditorEl = document.getElementById("code-editor");
const runBtn = document.getElementById("run-btn");
const resetBtn = document.getElementById("reset-btn");
const hintBtn = document.getElementById("hint-btn");
const winModal = document.getElementById("win-modal");
const winMessage = document.getElementById("win-message");
const nextBtn = document.getElementById("next-btn");

function loadLevel(idx) {
    currentLevel = idx;
    const lvl = levels[idx];
    grid = lvl.rows.map(r => r.split("").map(Number));
    agent = { ...lvl.start };
    isRunning = false;

    levelNumEl.textContent = idx + 1;
    missionBoxEl.textContent = lvl.mission;
    codeEditorEl.value = lvl.starterCode;
    logConsole("> Consola Python lista...", false);
    winModal.classList.add("hidden");

    renderWorld();
}

function renderWorld() {
    mcGridEl.innerHTML = "";
    const arrows = ["▲", "▶", "▼", "◀"];

    for (let r = 0; r < grid.length; r++) {
        for (let c = 0; c < grid[r].length; c++) {
            const tile = document.createElement("div");
            tile.className = "tile";
            const val = grid[r][c];

            if (val === 1) {
                tile.classList.add("tile-bedrock");
                tile.textContent = "⬛";
            } else if (val === 2) {
                tile.classList.add("tile-stone");
                tile.textContent = "🪨";
            } else if (val === 3) {
                tile.classList.add("tile-lava");
                tile.textContent = "🔥";
            } else {
                tile.classList.add("tile-grass");
                if (val === 4) tile.textContent = "💎";
            }

            if (r === agent.r && c === agent.c) {
                tile.innerHTML = `
                    <div class="agent-sprite">
                        🤖
                        <span class="dir-arrow dir-${agent.dir}">${arrows[agent.dir]}</span>
                    </div>
                `;
            }

            mcGridEl.appendChild(tile);
        }
    }
}

function logConsole(msg, isError = false) {
    consoleEl.textContent = msg;
    consoleEl.className = isError ? "console-output console-error" : "console-output";
}

function parsePythonCode(rawCode) {
    const lines = rawCode.split("\n");
    const commands = [];
    let i = 0;

    while (i < lines.length) {
        const line = lines[i];
        const trimmed = line.trim();

        if (trimmed === "" || trimmed.startsWith("#")) {
            i++;
            continue;
        }

        const forMatch = trimmed.match(/^for\s+\w+\s+in\s+range\((\d+)\)\s*:$/);
        if (forMatch) {
            const count = parseInt(forMatch[1], 10);
            const block = [];
            i++;

            while (i < lines.length && (lines[i].startsWith("    ") || lines[i].startsWith("\t") || lines[i].trim() === "")) {
                const subTrimmed = lines[i].trim();
                if (subTrimmed !== "" && !subTrimmed.startsWith("#")) {
                    block.push(subTrimmed);
                }
                i++;
            }

            if (block.length === 0) {
                throw new Error(`IndentationError en línea ${i}: se esperaba un bloque indentado dentro del 'for'.`);
            }

            for (let rep = 0; rep < count; rep++) {
                block.forEach(cmd => commands.push(validateCommand(cmd)));
            }
        } else {
            commands.push(validateCommand(trimmed));
            i++;
        }
    }

    return commands;
}

function validateCommand(cmd) {
    const valid = [
        "agente.avanzar()",
        "agente.girar_derecha()",
        "agente.girar_izquierda()",
        "agente.picar()"
    ];
    if (!valid.includes(cmd)) {
        throw new Error(`SyntaxError: Comando desconocido '${cmd}'`);
    }
    return cmd;
}
async function executeCommands() {
    if (isRunning) return;

    const lvl = levels[currentLevel];
    grid = lvl.rows.map(r => r.split("").map(Number));
    agent = { ...lvl.start };
    renderWorld();

    let queue = [];
    try {
        queue = parsePythonCode(codeEditorEl.value);
    } catch (err) {
        logConsole(`> ${err.message}`, true);
        return;
    }

    if (queue.length === 0) {
        logConsole("> Escribe al menos un comando antes de ejecutar.", true);
        return;
    }

    isRunning = true;
    logConsole("> Ejecutando script_agente.py...");

    const dr = [-1, 0, 1, 0];
    const dc = [0, 1, 0, -1];

    for (const cmd of queue) {
        await new Promise(res => setTimeout(res, 420));

        if (cmd === "agente.girar_derecha()") {
            agent.dir = (agent.dir + 1) % 4;
            logConsole("> agente.girar_derecha()");
        } else if (cmd === "agente.girar_izquierda()") {
            agent.dir = (agent.dir + 3) % 4;
            logConsole("> agente.girar_izquierda()");
        } else if (cmd === "agente.picar()") {
            const frontR = agent.r + dr[agent.dir];
            const frontC = agent.c + dc[agent.dir];
            if (grid[frontR] && grid[frontR][frontC] === 2) {
                grid[frontR][frontC] = 0;
                logConsole("> ⛏️ ¡Roca picada con éxito!");
            } else {
                logConsole("> No hay roca frente al Agente para picar.", true);
            }
        } else if (cmd === "agente.avanzar()") {
            const nextR = agent.r + dr[agent.dir];
            const nextC = agent.c + dc[agent.dir];
            const target = grid[nextR] ? grid[nextR][nextC] : 1;

            if (target === 1 || target === 2) {
                logConsole("> 💥 ¡El Agente chocó contra un bloque sólido!", true);
                isRunning = false;
                return;
            }

            agent.r = nextR;
            agent.c = nextC;
            logConsole("> agente.avanzar()");

            if (target === 3) {
                renderWorld();
                logConsole("> 🔥 ¡Oh no! El Agente cayó en la lava. Intenta de nuevo.", true);
                isRunning = false;
                return;
            }

            if (target === 4) {
                grid[nextR][nextC] = 0;
                diamonds++;
                diamondsEl.textContent = diamonds;
                renderWorld();
                logConsole("> 💎 ¡Diamante recolectado!");
                isRunning = false;
                showLevelWin();
                return;
            }
        }

        renderWorld();
    }

    isRunning = false;
    logConsole("> Fin del programa. El Agente aún no llega al diamante.", true);
}

function showLevelWin() {
    setTimeout(() => {
        if (currentLevel < levels.length - 1) {
            winMessage.textContent = `¡Superaste el Nivel ${currentLevel + 1}! Prepárate para el siguiente reto.`;
            nextBtn.textContent = "Siguiente Nivel ➔";
        } else {
            winMessage.textContent = `¡Completaste todos los niveles de CodeCraft con ${diamonds} diamantes!`;
            nextBtn.textContent = "🔄 Jugar desde el Nivel 1";
        }
        winModal.classList.remove("hidden");
    }, 350);
}

// Botones de inserción rápida
document.querySelectorAll(".cmd-chip").forEach(btn => {
    btn.addEventListener("click", () => {
        const text = btn.dataset.cmd;
        const current = codeEditorEl.value;
        codeEditorEl.value = current + (current.endsWith("\n") || current === "" ? "" : "\n") + text + "\n";
        codeEditorEl.focus();
    });
});

// Soporte para tecla Tab dentro del editor
codeEditorEl.addEventListener("keydown", (e) => {
    if (e.key === "Tab") {
        e.preventDefault();
        const start = codeEditorEl.selectionStart;
        const end = codeEditorEl.selectionEnd;
        codeEditorEl.value = codeEditorEl.value.substring(0, start) + "    " + codeEditorEl.value.substring(end);
        codeEditorEl.selectionStart = codeEditorEl.selectionEnd = start + 4;
    }
});

runBtn.addEventListener("click", executeCommands);
resetBtn.addEventListener("click", () => loadLevel(currentLevel));
hintBtn.addEventListener("click", () => {
    alert("💡 Pista:\n\n" + levels[currentLevel].hint);
});

nextBtn.addEventListener("click", () => {
    if (currentLevel < levels.length - 1) {
        loadLevel(currentLevel + 1);
    } else {
        diamonds = 0;
        diamondsEl.textContent = 0;
        loadLevel(0);
    }
});

loadLevel(0);
