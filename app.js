/* ==========================================================================
   CHAPTER 4 VISUAL LAB — INTERACTIVE ENGINE
   Pure Vanilla JS · Zero Dependencies · GitHub Pages Ready
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
    initNavScrollSpy();
    initAct1Book();
    initAct2Anatomy();
    initAct3HashMachine();
    initAct4Walkthrough();
    initAct4Sandbox();
    initAct5CryptoVault();
});

/* --------------------------------------------------------------------------
   SHARED HELPER: RENDER ARRAY + LINKED LIST BUCKETS
   -------------------------------------------------------------------------- */
function renderChainedBoard(container, buckets, highlightInfo = {}) {
    container.innerHTML = "";
    buckets.forEach((chain, idx) => {
        const row = document.createElement("div");
        row.className = "ht-row";
        if (highlightInfo.index === idx) {
            row.classList.add(highlightInfo.type === "found" ? "row-found" : "row-highlight");
        }

        const bucket = document.createElement("div");
        bucket.className = "array-bucket";
        bucket.innerHTML = `
      <span class="bucket-idx">[ ${idx} ]</span>
      <span class="bucket-head-tag">${chain.length ? "HEAD" : "EMPTY"}</span>
    `;
        row.appendChild(bucket);

        chain.forEach((entry, nodePos) => {
            const arrow = document.createElement("span");
            arrow.className = "chain-arrow";
            arrow.textContent = "──▶";
            row.appendChild(arrow);

            const node = document.createElement("div");
            node.className = "ll-node";
            if (highlightInfo.index === idx && nodePos === 0 && highlightInfo.type === "insert") {
                node.classList.add("node-new");
            }
            if (
                highlightInfo.index === idx &&
                highlightInfo.foundKey !== undefined &&
                String(entry.key) === String(highlightInfo.foundKey)
            ) {
                node.classList.add("node-hit");
            }

            const displayKey = typeof entry.key === "string" ? `"${entry.key}"` : entry.key;
            node.innerHTML = `
        <span class="node-key">${escapeHtml(String(displayKey))}</span>
        <span class="node-val">"${escapeHtml(String(entry.value))}"</span>
      `;
            row.appendChild(node);
        });

        const endArrow = document.createElement("span");
        endArrow.className = "chain-arrow";
        endArrow.textContent = "──▶";
        row.appendChild(endArrow);

        const nullPill = document.createElement("span");
        nullPill.className = "null-pill";
        nullPill.textContent = "null";
        row.appendChild(nullPill);

        container.appendChild(row);
    });
}

function escapeHtml(str) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/* --------------------------------------------------------------------------
   STICKY NAV SCROLL SPY
   -------------------------------------------------------------------------- */
function initNavScrollSpy() {
    const pills = document.querySelectorAll(".act-pill");
    const sections = document.querySelectorAll(".story-act");

    window.addEventListener(
        "scroll",
        () => {
            let currentId = "act-1";
            sections.forEach((sec) => {
                const top = sec.getBoundingClientRect().top;
                if (top <= 160) currentId = sec.id;
            });
            pills.forEach((p) => {
                p.classList.toggle("active", p.dataset.act === currentId);
            });
        },
        { passive: true },
    );
}

/* --------------------------------------------------------------------------
   ACT 1: INTERACTIVE BOOK & TABLE OF CONTENTS
   -------------------------------------------------------------------------- */
function initAct1Book() {
    const bookPages = {
        78: {
            title: "4.1 Introduction",
            body: "Arrays and linked lists store elements by index. Searching an unsorted array takes O(n) linear time because you may inspect every element. Key-Value pairs solve this by mapping a meaningful key directly to its location.",
        },
        79: {
            title: "4.2 Structure of Hashtable",
            body: 'A hash function converts any key (like "name") into an integer index inside a fixed-size array. Both Key and Value are stored together so different keys that land in the same slot can still be distinguished.',
        },
        80: {
            title: "4.3 Collision Handle",
            body: "When two keys hash to the same index, a Collision happens. Forward Chaining attaches a linked list to each index and inserts new colliding pairs at the front (head) for fast O(1) insertion.",
        },
        81: {
            title: "4.4 Hashtable Example",
            body: "Using hash(key) = key % 5, inserting 12, 5, 17, 10, 22, and 15 demonstrates collisions at indices 2 and 0. Forward chaining links colliding items cleanly without overwriting existing data.",
        },
        82: {
            title: "4.5 Cryptographic Hashing",
            body: "Cryptographic hashes like SHA-256 turn any input into a fixed-length hex fingerprint. They are deterministic, one-way (irreversible), and collision-resistant—ideal for passwords and tamper detection.",
        },
    };

    const tocItems = document.querySelectorAll(".toc-item");
    const rightPage = document.getElementById("book-right-page");
    const pageNumEl = document.getElementById("right-page-num");
    const pageTitleEl = document.getElementById("right-page-title");
    const pageBodyEl = document.getElementById("right-page-body");
    const kvPreviewEl = document.getElementById("book-kv-preview");
    const stepsBadge = document.getElementById("book-steps-badge");
    const btnLinear = document.getElementById("btn-linear-scan");
    const btnTocJump = document.getElementById("btn-toc-jump");

    let scanTimer = null;

    function openPage(pageNum, keyLabel, stepText, modeClass) {
        const info = bookPages[pageNum] || {
            title: `Scanning Page ${pageNum}...`,
            body: "Flipping page by page without an index—checking if this page contains '4.4 Hashtable Example'...",
        };

        pageNumEl.textContent = pageNum;
        pageTitleEl.textContent = info.title;
        pageBodyEl.textContent = info.body;

        rightPage.classList.remove("page-flipping");
        void rightPage.offsetWidth;
        rightPage.classList.add("page-flipping");

        tocItems.forEach((item) => {
            item.classList.toggle("active", Number(item.dataset.page) === pageNum);
        });

        if (keyLabel) {
            kvPreviewEl.innerHTML = `Key: <code>"${escapeHtml(keyLabel)}"</code> ➔ Value: <code>Page ${pageNum}</code>`;
        }

        if (stepText) {
            stepsBadge.textContent = stepText;
            stepsBadge.className = "readout-value " + (modeClass || "");
        }
    }

    tocItems.forEach((item) => {
        item.addEventListener("click", () => {
            if (scanTimer) clearInterval(scanTimer);
            const page = Number(item.dataset.page);
            const key = item.dataset.key;
            openPage(page, key, "1 Step — O(1) Constant", "fast");
        });
    });

    btnTocJump.addEventListener("click", () => {
        if (scanTimer) clearInterval(scanTimer);
        openPage(81, "4.4 Hashtable Example", "1 Step — O(1) Constant", "fast");
    });

    btnLinear.addEventListener("click", () => {
        if (scanTimer) clearInterval(scanTimer);
        let current = 1;
        btnLinear.disabled = true;

        scanTimer = setInterval(() => {
            current += 4;
            if (current >= 81) {
                clearInterval(scanTimer);
                scanTimer = null;
                btnLinear.disabled = false;
                openPage(81, "4.4 Hashtable Example", "81 Steps — O(n) Linear Scan", "slow");
            } else {
                openPage(current, null, `Scanning... ${current} pages checked`, "slow");
            }
        }, 55);
    });
}

/* --------------------------------------------------------------------------
   ACT 2: ANATOMY OF A HASH TABLE (ARRAY + LINKED LISTS)
   -------------------------------------------------------------------------- */
function initAct2Anatomy() {
    const board = document.getElementById("anatomy-board");
    const caption = document.getElementById("anatomy-caption");
    const spotBtns = document.querySelectorAll(".spot-btn");
    const btnCollide = document.getElementById("btn-anatomy-collide");
    const btnReset = document.getElementById("btn-anatomy-reset");

    const spotNotes = {
        all: "<strong>Full Structure:</strong> An array of size 5 holds bucket pointers. Each node stores <em>both</em> the Key and Value so we can tell different keys apart if they share an index.",
        array: "<strong>1. The Array (Indices 0–4):</strong> Contiguous memory slots allow instant O(1) jumps once we know the slot index.",
        nodes: "<strong>2. [Key | Value] Nodes:</strong> Storing the key alongside the value is essential—if two keys land in Index 2, we inspect each node's key to find the right match.",
        chains: "<strong>3. Linked List Chains:</strong> When a collision happens, new nodes are inserted at the <em>front (head)</em> of the list in O(1) time without shifting elements.",
    };

    let collided = false;

    function getInitialData() {
        return [[{ key: 5, value: "Orange" }], [], [{ key: 12, value: "Apple" }], [], []];
    }

    let buckets = getInitialData();

    function render(highlight = {}) {
        renderChainedBoard(board, buckets, highlight);
    }

    spotBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            spotBtns.forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            const mode = btn.dataset.spot;
            board.className = "ht-blueprint" + (mode !== "all" ? ` spot-${mode}` : "");
            caption.innerHTML = spotNotes[mode];
        });
    });

    btnCollide.addEventListener("click", () => {
        if (collided) return;
        collided = true;
        buckets[2].unshift({ key: 17, value: "Banana" });
        render({ index: 2, type: "insert" });
        caption.innerHTML =
            '<strong>Collision Resolved (Forward Chaining):</strong> <code>(17, "Banana")</code> also hashed to Index 2! It snapped onto the <strong>head</strong> of Index 2\'s linked list, pushing <code>(12, "Apple")</code> to the right.';
        btnCollide.disabled = true;
    });

    btnReset.addEventListener("click", () => {
        collided = false;
        buckets = getInitialData();
        btnCollide.disabled = false;
        render();
        caption.innerHTML = spotNotes.all;
    });

    render();
}

/* --------------------------------------------------------------------------
   ACT 3: THE MAGICAL HASH MACHINE
   -------------------------------------------------------------------------- */
function initAct3HashMachine() {
    const modeBtns = document.querySelectorAll(".mode-btn");
    const keyInput = document.getElementById("machine-key");
    const valInput = document.getElementById("machine-val");
    const btnInsert = document.getElementById("btn-machine-insert");
    const btnSearch = document.getElementById("btn-machine-search");
    const presetNaruto = document.getElementById("preset-naruto");
    const presetMean = document.getElementById("preset-mean");
    const btnReset = document.getElementById("btn-machine-reset");

    const machineBox = document.getElementById("hash-machine-box");
    const screenInput = document.getElementById("screen-input");
    const screenMath = document.getElementById("screen-math");
    const screenMod = document.getElementById("screen-mod");
    const machineStatus = document.getElementById("machine-status");
    const arrayGrid = document.getElementById("machine-array-grid");

    let keyMode = "string"; // "string" | "int"
    let buckets = [[], [], [], [], []];

    function computeHash(rawKey) {
        if (keyMode === "int") {
            const num = parseInt(rawKey, 10);
            if (Number.isNaN(num)) return null;
            const idx = ((num % 5) + 5) % 5;
            return {
                normalizedKey: num,
                displayInput: String(num),
                mathText: `Integer key = ${num}`,
                modText: `${num} % 5 = ${idx}`,
                index: idx,
            };
        } else {
            const str = String(rawKey).trim();
            if (!str) return null;
            const codes = Array.from(str).map((ch) => ch.charCodeAt(0));
            const sum = codes.reduce((acc, n) => acc + n, 0);
            const idx = sum % 5;
            const breakdown = codes.length <= 6 ? `${codes.join(" + ")} = ${sum}` : `ASCII sum (${codes.length} chars) = ${sum}`;
            return {
                normalizedKey: str,
                displayInput: `"${str}"`,
                mathText: breakdown,
                modText: `${sum} % 5 = ${idx}`,
                index: idx,
            };
        }
    }

    function pulseMachine() {
        machineBox.classList.remove("machine-active");
        void machineBox.offsetWidth;
        machineBox.classList.add("machine-active");
    }

    function handleInsert() {
        const info = computeHash(keyInput.value);
        if (!info) {
            machineStatus.innerHTML =
                keyMode === "int" ? "Please enter a valid whole number key." : "Please enter a non-empty text key.";
            return;
        }
        const val = valInput.value.trim() || "Value";
        pulseMachine();

        screenInput.textContent = info.displayInput;
        screenMath.textContent = info.mathText;
        screenMod.innerHTML = `${info.modText.split("=")[0]}= <strong>${info.index}</strong>`;

        const chain = buckets[info.index];
        const existingIdx = chain.findIndex((item) => String(item.key) === String(info.normalizedKey));

        if (existingIdx !== -1) {
            chain[existingIdx].value = val;
            machineStatus.innerHTML = `Updated existing key <code>${escapeHtml(
                info.displayInput,
            )}</code> at <strong>Index ${info.index}</strong>.`;
            renderChainedBoard(arrayGrid, buckets, { index: info.index, type: "found", foundKey: info.normalizedKey });
            return;
        }

        const hadCollision = chain.length > 0;
        chain.unshift({ key: info.normalizedKey, value: val });

        if (hadCollision) {
            machineStatus.innerHTML = `⚡ <strong>Collision at Index ${info.index}!</strong> Both keys hash to <code>${info.index}</code>. Forward Chaining prepended <code>(${escapeHtml(
                info.displayInput,
            )}, "${escapeHtml(val)}")</code> to the head of the list.`;
        } else {
            machineStatus.innerHTML = `✔ Routed <code>${escapeHtml(
                info.displayInput,
            )}</code> straight into empty slot <strong>Index ${info.index}</strong>!`;
        }

        renderChainedBoard(arrayGrid, buckets, { index: info.index, type: "insert" });
    }

    function handleSearch() {
        const info = computeHash(keyInput.value);
        if (!info) return;
        pulseMachine();

        screenInput.textContent = info.displayInput;
        screenMath.textContent = info.mathText;
        screenMod.innerHTML = `${info.modText.split("=")[0]}= <strong>${info.index}</strong>`;

        const chain = buckets[info.index];
        const pos = chain.findIndex((item) => String(item.key) === String(info.normalizedKey));

        if (pos !== -1) {
            machineStatus.innerHTML = `🎯 <strong>Found in ${pos + 1} node check(s)!</strong> Jumped directly to <strong>Index ${
                info.index
            }</strong> and matched key <code>${escapeHtml(info.displayInput)}</code> → <strong>"${escapeHtml(
                chain[pos].value,
            )}"</strong>.`;
            renderChainedBoard(arrayGrid, buckets, {
                index: info.index,
                type: "found",
                foundKey: info.normalizedKey,
            });
        } else {
            machineStatus.innerHTML = `❌ Hash jumped to <strong>Index ${info.index}</strong> (${chain.length} node(s) checked), but key <code>${escapeHtml(
                info.displayInput,
            )}</code> is not in the table.`;
            renderChainedBoard(arrayGrid, buckets, { index: info.index, type: "insert" });
        }
    }

    modeBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            modeBtns.forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            keyMode = btn.dataset.keymode;
            buckets = [[], [], [], [], []];
            renderChainedBoard(arrayGrid, buckets);

            if (keyMode === "string") {
                keyInput.value = "name";
                valInput.value = "Naruto Uzumaki";
                screenInput.textContent = '"name"';
                screenMath.textContent = "110 + 97 + 109 + 101 = 417";
                screenMod.innerHTML = "417 % 5 = <strong>2</strong>";
            } else {
                keyInput.value = "12";
                valInput.value = "Apple";
                screenInput.textContent = "12";
                screenMath.textContent = "Integer key = 12";
                screenMod.innerHTML = "12 % 5 = <strong>2</strong>";
            }
            machineStatus.innerHTML = "Mode switched! Click <strong>Hash &amp; Insert</strong> to test.";
        });
    });

    presetNaruto.addEventListener("click", () => {
        modeBtns[0].click();
        keyInput.value = "name";
        valInput.value = "Naruto Uzumaki";
        handleInsert();
    });

    presetMean.addEventListener("click", () => {
        if (keyMode !== "string") modeBtns[0].click();
        if (buckets[2].length === 0) {
            buckets[2].unshift({ key: "name", value: "Naruto Uzumaki" });
        }
        keyInput.value = "mean";
        valInput.value = "Sasuke Uchiha";
        handleInsert();
    });

    btnReset.addEventListener("click", () => {
        buckets = [[], [], [], [], []];
        renderChainedBoard(arrayGrid, buckets);
        machineStatus.innerHTML = "Table cleared. Enter a key and value above!";
    });

    btnInsert.addEventListener("click", handleInsert);
    btnSearch.addEventListener("click", handleSearch);

    renderChainedBoard(arrayGrid, buckets);
}

/* --------------------------------------------------------------------------
   ACT 4A: SECTION 4.4 TEXTBOOK WALKTHROUGH
   -------------------------------------------------------------------------- */
function initAct4Walkthrough() {
    const labTabs = document.querySelectorAll(".lab-tab");
    const panels = document.querySelectorAll(".lab-panel");

    labTabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            labTabs.forEach((t) => t.classList.remove("active"));
            panels.forEach((p) => p.classList.remove("active"));
            tab.classList.add("active");
            document.getElementById(`panel-${tab.dataset.labtab}`).classList.add("active");
        });
    });

    const steps = [
        {
            label: "Start",
            narration:
                "<strong>Initial State:</strong> We create an empty hash table of size <code>5</code> (indices 0 to 4) using <code>hash(key) = key % 5</code> and <strong>Forward Chaining</strong>.",
            highlight: {},
            buckets: [[], [], [], [], []],
        },
        {
            label: "Step 1",
            narration:
                '<strong>Step 1 — Insert (Key: 12, Value: "Apple"):</strong> <code>12 % 5 = 2</code>. Index 2 is empty, so <code>(12, "Apple")</code> is stored directly at Index 2.',
            highlight: { index: 2, type: "insert" },
            buckets: [[], [], [{ key: 12, value: "Apple" }], [], []],
        },
        {
            label: "Step 2",
            narration:
                '<strong>Step 2 — Insert (Key: 5, Value: "Orange"):</strong> <code>5 % 5 = 0</code>. Index 0 is empty, so <code>(5, "Orange")</code> is stored at Index 0.',
            highlight: { index: 0, type: "insert" },
            buckets: [[{ key: 5, value: "Orange" }], [], [{ key: 12, value: "Apple" }], [], []],
        },
        {
            label: "Step 3",
            narration:
                '<strong>Step 3 — Insert (Key: 17, Value: "Banana"):</strong> <code>17 % 5 = 2</code>. <strong>Collision at Index 2!</strong> Using Forward Chaining, <code>(17, "Banana")</code> is inserted at the <em>beginning</em> of Index 2\'s linked list.',
            highlight: { index: 2, type: "insert" },
            buckets: [
                [{ key: 5, value: "Orange" }],
                [],
                [
                    { key: 17, value: "Banana" },
                    { key: 12, value: "Apple" },
                ],
                [],
                [],
            ],
        },
        {
            label: "Step 4",
            narration:
                '<strong>Step 4 — Insert (Key: 10, Value: "Grapes"):</strong> <code>10 % 5 = 0</code>. <strong>Collision at Index 0!</strong> <code>(10, "Grapes")</code> is prepended to the head of Index 0\'s list.',
            highlight: { index: 0, type: "insert" },
            buckets: [
                [
                    { key: 10, value: "Grapes" },
                    { key: 5, value: "Orange" },
                ],
                [],
                [
                    { key: 17, value: "Banana" },
                    { key: 12, value: "Apple" },
                ],
                [],
                [],
            ],
        },
        {
            label: "Step 5",
            narration:
                '<strong>Step 5 — Insert (Key: 22, Value: "Watermelon"):</strong> <code>22 % 5 = 2</code>. <strong>Collision at Index 2!</strong> <code>(22, "Watermelon")</code> becomes the new head of Index 2\'s chain.',
            highlight: { index: 2, type: "insert" },
            buckets: [
                [
                    { key: 10, value: "Grapes" },
                    { key: 5, value: "Orange" },
                ],
                [],
                [
                    { key: 22, value: "Watermelon" },
                    { key: 17, value: "Banana" },
                    { key: 12, value: "Apple" },
                ],
                [],
                [],
            ],
        },
        {
            label: "Step 6",
            narration:
                '<strong>Step 6 — Insert (Key: 15, Value: "Pineapple"):</strong> <code>15 % 5 = 0</code>. <strong>Collision at Index 0!</strong> <code>(15, "Pineapple")</code> becomes the head of Index 0\'s chain. All 6 entries are preserved without overwriting!',
            highlight: { index: 0, type: "insert" },
            buckets: [
                [
                    { key: 15, value: "Pineapple" },
                    { key: 10, value: "Grapes" },
                    { key: 5, value: "Orange" },
                ],
                [],
                [
                    { key: 22, value: "Watermelon" },
                    { key: 17, value: "Banana" },
                    { key: 12, value: "Apple" },
                ],
                [],
                [],
            ],
        },
    ];

    const pillsContainer = document.getElementById("wt-step-pills");
    const narrationEl = document.getElementById("wt-narration");
    const boardEl = document.getElementById("wt-board");
    const btnPrev = document.getElementById("wt-prev");
    const btnNext = document.getElementById("wt-next");
    const btnPlay = document.getElementById("wt-play");

    let currentStep = 0;
    let playTimer = null;

    steps.forEach((_, idx) => {
        const pill = document.createElement("button");
        pill.className = "wt-pill";
        pill.textContent = idx;
        pill.title = `Go to Step ${idx}`;
        pill.addEventListener("click", () => {
            stopAutoPlay();
            renderStep(idx);
        });
        pillsContainer.appendChild(pill);
    });

    function stopAutoPlay() {
        if (playTimer) {
            clearInterval(playTimer);
            playTimer = null;
            btnPlay.textContent = "▶ Auto Play";
        }
    }

    function renderStep(idx) {
        currentStep = idx;
        const step = steps[idx];
        narrationEl.innerHTML = step.narration;
        renderChainedBoard(boardEl, step.buckets, step.highlight);

        btnPrev.disabled = idx === 0;
        btnNext.disabled = idx === steps.length - 1;

        pillsContainer.querySelectorAll(".wt-pill").forEach((p, i) => {
            p.classList.toggle("active", i === idx);
        });
    }

    btnPrev.addEventListener("click", () => {
        stopAutoPlay();
        if (currentStep > 0) renderStep(currentStep - 1);
    });

    btnNext.addEventListener("click", () => {
        stopAutoPlay();
        if (currentStep < steps.length - 1) renderStep(currentStep + 1);
    });

    btnPlay.addEventListener("click", () => {
        if (playTimer) {
            stopAutoPlay();
            return;
        }
        if (currentStep === steps.length - 1) renderStep(0);
        btnPlay.textContent = "⏸ Pause";
        playTimer = setInterval(() => {
            if (currentStep < steps.length - 1) {
                renderStep(currentStep + 1);
            } else {
                stopAutoPlay();
            }
        }, 1500);
    });

    renderStep(0);
}

/* --------------------------------------------------------------------------
   ACT 4B: 3-METHOD COLLISION SANDBOX (CHAINING / LINEAR / DOUBLE HASHING)
   -------------------------------------------------------------------------- */
function initAct4Sandbox() {
    const methodCards = document.querySelectorAll(".method-card");
    const sizeSelect = document.getElementById("sb-size");
    const keyInput = document.getElementById("sb-key");
    const valInput = document.getElementById("sb-val");
    const btnInsert = document.getElementById("sb-insert");
    const btnSearch = document.getElementById("sb-search");
    const btnLoadBook = document.getElementById("sb-load-book");
    const btnClear = document.getElementById("sb-clear");
    const banner = document.getElementById("sb-banner");
    const board = document.getElementById("sb-board");

    let method = "chaining"; // "chaining" | "linear" | "double"
    let size = 5;
    let chainTable = createEmptyChainTable(size);
    let openTable = new Array(size).fill(null);

    function createEmptyChainTable(n) {
        return Array.from({ length: n }, () => []);
    }

    function resetTables() {
        size = parseInt(sizeSelect.value, 10);
        chainTable = createEmptyChainTable(size);
        openTable = new Array(size).fill(null);
        renderSandbox();
    }

    function h1(key) {
        return ((key % size) + size) % size;
    }

    // Dial 2 stride for Double Hashing: guaranteed >= 1 and coprime to sizes 5, 7, 9
    function h2(key) {
        const modBase = size - 1; // 4 for size 5, 6 for size 7, 8 for size 9
        let step = 1 + (((key % modBase) + modBase) % modBase);
        // Ensure step shares no factor with size (e.g., for size 9, avoid step 3 or 6)
        while (gcd(step, size) !== 1) {
            step = (step % modBase) + 1;
        }
        return step;
    }

    function gcd(a, b) {
        return b === 0 ? a : gcd(b, a % b);
    }

    function renderSandbox(probeMeta = {}) {
        if (method === "chaining") {
            board.className = "ht-blueprint";
            renderChainedBoard(board, chainTable, probeMeta);
            return;
        }

        board.className = "oa-grid";
        board.innerHTML = "";

        openTable.forEach((slot, idx) => {
            const card = document.createElement("div");
            card.className = "oa-slot";

            const probeOrder = probeMeta.probed ? probeMeta.probed.indexOf(idx) : -1;
            if (probeMeta.placedIndex === idx) {
                card.classList.add("slot-placed");
            } else if (probeOrder !== -1) {
                card.classList.add("slot-probed");
            }

            const badgeHtml = probeOrder !== -1 ? `<span class="oa-probe-badge">Probe #${probeOrder + 1}</span>` : "";

            card.innerHTML = `
        <div class="oa-slot-header">
          <span>Index [ ${idx} ]</span>
          ${badgeHtml}
        </div>
        <div class="oa-content">
          ${slot ? `<span>(${slot.key}, "${escapeHtml(slot.value)}")</span>` : `<span class="oa-empty">Empty</span>`}
        </div>
      `;
            board.appendChild(card);
        });
    }

    function insertItem(rawKey, rawVal) {
        const key = parseInt(rawKey, 10);
        if (Number.isNaN(key)) {
            banner.innerHTML = "Please enter a valid integer key.";
            return;
        }
        const value = rawVal.trim() || "Item";
        const startIdx = h1(key);

        if (method === "chaining") {
            const chain = chainTable[startIdx];
            const existing = chain.find((e) => e.key === key);
            if (existing) {
                existing.value = value;
                banner.innerHTML = `Updated key <code>${key}</code> at Index <strong>${startIdx}</strong>.`;
                renderSandbox({ index: startIdx, type: "found", foundKey: key });
                return;
            }
            const collided = chain.length > 0;
            chain.unshift({ key, value });
            banner.innerHTML = collided
                ? `<strong>Forward Chaining:</strong> <code>${key} % ${size} = ${startIdx}</code> collided! Prepended <code>(${key}, "${escapeHtml(
                      value,
                  )}")</code> to head of Index ${startIdx}.`
                : `<strong>Inserted:</strong> <code>${key} % ${size} = ${startIdx}</code> placed into empty slot Index ${startIdx}.`;
            renderSandbox({ index: startIdx, type: "insert" });
            return;
        }

        // Open Addressing: Linear Probing OR Double Hashing
        const stride = method === "linear" ? 1 : h2(key);
        const probed = [];

        for (let step = 0; step < size; step++) {
            const idx = (startIdx + step * stride) % size;
            probed.push(idx);

            if (openTable[idx] === null || openTable[idx].key === key) {
                openTable[idx] = { key, value };
                if (step === 0) {
                    banner.innerHTML = `✔ <strong>Direct Hit:</strong> Dial 1 computed <code>${key} % ${size} = ${startIdx}</code>. Slot ${startIdx} was empty!`;
                } else if (method === "linear") {
                    banner.innerHTML = `⚡ <strong>Linear Probing:</strong> Index <code>${startIdx}</code> was full! Stepped <code>+1</code> slot at a time along path <code>[${probed.join(
                        " → ",
                    )}]</code> and landed at <strong>Index ${idx}</strong>.`;
                } else {
                    banner.innerHTML = `🎯 <strong>Double Hashing (Two-Dial Leap):</strong> Dial 1 hit collision at <code>${startIdx}</code>. Dial 2 calculated custom jump stride <code>h2(${key}) = ${stride}</code>, leaping along <code>[${probed.join(
                        " → ",
                    )}]</code> to land at <strong>Index ${idx}</strong>!`;
                }
                renderSandbox({ probed, placedIndex: idx });
                return;
            }
        }

        banner.innerHTML = `⚠️ <strong>Table Full!</strong> Probed all ${size} slots <code>[${probed.join(
            " → ",
        )}]</code> without finding an open slot.`;
        renderSandbox({ probed });
    }

    function searchItem(rawKey) {
        const key = parseInt(rawKey, 10);
        if (Number.isNaN(key)) return;
        const startIdx = h1(key);

        if (method === "chaining") {
            const chain = chainTable[startIdx];
            const pos = chain.findIndex((e) => e.key === key);
            if (pos !== -1) {
                banner.innerHTML = `🎯 <strong>Found!</strong> Jumped to Index <code>${startIdx}</code> and traversed ${
                    pos + 1
                } node(s) to find <code>(${key}, "${escapeHtml(chain[pos].value)}")</code>.`;
                renderSandbox({ index: startIdx, type: "found", foundKey: key });
            } else {
                banner.innerHTML = `❌ Key <code>${key}</code> not found at Index <code>${startIdx}</code>.`;
                renderSandbox({ index: startIdx, type: "insert" });
            }
            return;
        }

        const stride = method === "linear" ? 1 : h2(key);
        const probed = [];

        for (let step = 0; step < size; step++) {
            const idx = (startIdx + step * stride) % size;
            probed.push(idx);
            const slot = openTable[idx];
            if (slot === null) {
                banner.innerHTML = `❌ Stopped at empty Index <code>${idx}</code> after ${probed.length} probe(s): Key <code>${key}</code> is not in the table.`;
                renderSandbox({ probed });
                return;
            }
            if (slot.key === key) {
                banner.innerHTML = `🎯 <strong>Found in ${probed.length} probe(s)!</strong> Path <code>[${probed.join(
                    " → ",
                )}]</code> located <code>(${key}, "${escapeHtml(slot.value)}")</code> at <strong>Index ${idx}</strong>.`;
                renderSandbox({ probed, placedIndex: idx });
                return;
            }
        }
        banner.innerHTML = `❌ Key <code>${key}</code> not found after probing all slots.`;
        renderSandbox({ probed });
    }

    methodCards.forEach((card) => {
        card.addEventListener("click", () => {
            methodCards.forEach((c) => c.classList.remove("active"));
            card.classList.add("active");
            method = card.dataset.method;
            resetTables();
            banner.innerHTML =
                method === "double"
                    ? "<strong>Double Hashing Active:</strong> Dial 1 computes <code>key % size</code>; if occupied, Dial 2 computes a custom jump stride so colliding keys leap across different paths!"
                    : `Switched to <strong>${card.querySelector("strong").textContent}</strong>. Insert keys or click <strong>Load Book Fruits</strong>.`;
        });
    });

    sizeSelect.addEventListener("change", resetTables);

    btnInsert.addEventListener("click", () => insertItem(keyInput.value, valInput.value));
    btnSearch.addEventListener("click", () => searchItem(keyInput.value));

    btnLoadBook.addEventListener("click", () => {
        resetTables();
        const bookItems = [
            { key: 12, val: "Apple" },
            { key: 5, val: "Orange" },
            { key: 17, val: "Banana" },
            { key: 10, val: "Grapes" },
            { key: 22, val: "Watermelon" },
        ];
        bookItems.forEach((it) => insertItem(it.key, it.val));
        banner.innerHTML = `Loaded 5 book fruit pairs using <strong>${
            method === "chaining" ? "Forward Chaining" : method === "linear" ? "Linear Probing" : "Double Hashing"
        }</strong>. Try searching or inserting <code>15</code>!`;
    });

    btnClear.addEventListener("click", () => {
        resetTables();
        banner.innerHTML = "Table cleared.";
    });

    renderSandbox();
}

/* --------------------------------------------------------------------------
   ACT 5: CRYPTOGRAPHIC HASHING VAULT (WEB CRYPTO + FALLBACK)
   -------------------------------------------------------------------------- */
function initAct5CryptoVault() {
    const cryptoInput = document.getElementById("crypto-input");
    const sha256Out = document.getElementById("crypto-sha256-out");
    const btnAvalanche = document.getElementById("btn-avalanche-demo");
    const avalancheBox = document.getElementById("avalanche-compare");
    const prevOut = document.getElementById("crypto-prev-out");

    const msgOriginal = document.getElementById("msg-original");
    const msgReceived = document.getElementById("msg-received");
    const hashOriginal = document.getElementById("hash-original");
    const hashReceived = document.getElementById("hash-received");
    const integrityBadge = document.getElementById("integrity-badge");

    let lastHash = "";

    async function sha256Hex(message) {
        if (window.crypto && window.crypto.subtle && window.isSecureContext) {
            const data = new TextEncoder().encode(message);
            const digest = await window.crypto.subtle.digest("SHA-256", data);
            return Array.from(new Uint8Array(digest))
                .map((b) => b.toString(16).padStart(2, "0"))
                .join("");
        }
        return pureJsSha256(message);
    }

    async function updateExplorer() {
        const hash = await sha256Hex(cryptoInput.value);
        sha256Out.textContent = hash;
        lastHash = hash;
    }

    async function updateIntegrityCheck() {
        const h1 = await sha256Hex(msgOriginal.value);
        const h2 = await sha256Hex(msgReceived.value);
        hashOriginal.textContent = h1;
        hashReceived.textContent = h2;

        if (h1 === h2) {
            integrityBadge.textContent = "✔ VERIFIED MATCH";
            integrityBadge.className = "integrity-pill valid";
        } else {
            integrityBadge.textContent = "✖ TAMPERED (MISMATCH)";
            integrityBadge.className = "integrity-pill tampered";
        }
    }

    cryptoInput.addEventListener("input", updateExplorer);

    btnAvalanche.addEventListener("click", async () => {
        prevOut.textContent = lastHash;
        avalancheBox.hidden = false;

        const current = cryptoInput.value || "NarutoUzumaki2026";
        const lastChar = current.slice(-1);
        const nextChar = lastChar === "7" ? "6" : "7";
        cryptoInput.value = current.slice(0, -1) + nextChar;
        await updateExplorer();
    });

    msgOriginal.addEventListener("input", updateIntegrityCheck);
    msgReceived.addEventListener("input", updateIntegrityCheck);

    updateExplorer();
    updateIntegrityCheck();
}

/* Pure-JS SHA-256 fallback so local file:// previews work identically to HTTPS */
function pureJsSha256(ascii) {
    function rightRotate(value, amount) {
        return (value >>> amount) | (value << (32 - amount));
    }
    const mathPow = Math.pow;
    const maxWord = mathPow(2, 32);
    let result = "";
    const words = [];
    const asciiBitLength = ascii.length * 8;
    const hash = [];
    const k = [];
    let primeCounter = 0;

    const isComposite = {};
    for (let candidate = 2; primeCounter < 64; candidate++) {
        if (!isComposite[candidate]) {
            for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
            hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
            k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
        }
    }

    ascii += "\x80";
    while ((ascii.length % 64) - 56) ascii += "\x00";
    for (let i = 0; i < ascii.length; i++) {
        const j = ascii.charCodeAt(i);
        words[i >> 2] |= j << (((3 - i) % 4) * 8);
    }
    words[words.length] = (asciiBitLength / maxWord) | 0;
    words[words.length] = asciiBitLength;

    for (let j = 0; j < words.length; ) {
        const w = words.slice(j, (j += 16));
        const oldHash = hash.slice(0);

        for (let i = 0; i < 64; i++) {
            const w15 = w[i - 15];
            const w2 = w[i - 2];
            const a = hash[0];
            const e = hash[4];
            const temp1 =
                hash[7] +
                (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
                ((e & hash[5]) ^ (~e & hash[6])) +
                k[i] +
                (w[i] =
                    i < 16
                        ? w[i]
                        : (w[i - 16] +
                              (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                              w[i - 7] +
                              (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
                          0);
            const temp2 =
                (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
                ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));

            hash.unshift((temp1 + temp2) | 0);
            hash[4] = (hash[4] + temp1) | 0;
            hash.pop();
        }

        for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }

    for (let i = 0; i < 8; i++) {
        for (let j = 3; j + 1; j--) {
            const b = (hash[i] >> (j * 8)) & 255;
            result += (b < 16 ? 0 : "") + b.toString(16);
        }
    }
    return result;
}
