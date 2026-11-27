/* ==========================================================================
   CHAPTER 4 VISUAL LAB — INTERACTIVE ENGINE
   Pure Vanilla JS · Zero Dependencies · Deliberate Step-by-Step Pacing
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
    initNavScrollSpy();
    initAct1Book();
    initAct2Anatomy();
    initAct3HashMachine();
    initAct4CollisionLab();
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
            arrow.textContent = "-->";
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
        endArrow.textContent = "-->";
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
   ACT 1: LIGHT OPEN BOOK + SELECTABLE CHAPTER + LINEAR VS HASH LOOKUP
   -------------------------------------------------------------------------- */
function initAct1Book() {
    const bookPages = {
        78: {
            key: "4.1 Introduction",
            title: "4.1 Introduction",
            body: "Arrays and linked lists store elements by index. Searching an unsorted array takes O(n) linear time because you may inspect every element. Key-Value pairs solve this by mapping a meaningful key directly to its location.",
        },
        92: {
            key: "4.2 Structure of Hashtable",
            title: "4.2 Structure of Hashtable",
            body: 'A hash function converts any key (like "name") into an integer index inside a fixed-size array. Both Key and Value are stored together so different keys that land in the same slot can still be distinguished.',
        },
        106: {
            key: "4.3 Collision Handle",
            title: "4.3 Collision Handle",
            body: "When two keys hash to the same index, a Collision happens. Forward Chaining attaches a linked list to each index and inserts new colliding pairs at the front (head) for fast O(1) insertion.",
        },
        120: {
            key: "4.4 Hashtable Example",
            title: "4.4 Hashtable Example",
            body: "Using hash(key) = key % 5, inserting 12, 5, 17, 10, 22, and 15 demonstrates collisions at indices 2 and 0. Forward chaining links colliding items cleanly without overwriting existing data.",
        },
        134: {
            key: "4.5 Cryptographic Hashing",
            title: "4.5 Cryptographic Hashing",
            body: "Cryptographic hashes like SHA-256 turn any input into a fixed-length hex fingerprint. They are deterministic, one-way (irreversible), and collision-resistant—ideal for passwords and tamper detection.",
        },
    };

    const tocItems = document.querySelectorAll(".toc-item");
    const targetSelect = document.getElementById("book-target-select");
    const rightPage = document.getElementById("book-right-page");
    const pageNumEl = document.getElementById("right-page-num");
    const pageTitleEl = document.getElementById("right-page-title");
    const pageBodyEl = document.getElementById("right-page-body");
    const pySnippetEl = document.getElementById("book-py-snippet");
    const kvPreviewEl = document.getElementById("book-kv-preview");
    const stepsBadge = document.getElementById("book-steps-badge");
    const btnLinear = document.getElementById("btn-linear-scan");
    const btnTocJump = document.getElementById("btn-toc-jump");

    let scanTimer = null;

    function openPage(pageNum, targetKey, stepText, modeClass, animateFlip = true) {
        const info = bookPages[pageNum] || {
            title: `Scanning Page ${pageNum}...`,
            body: `Checking Page ${pageNum} against target "${targetKey}"... Not a match yet, turning to next page.`,
        };

        pageNumEl.textContent = pageNum;
        pageTitleEl.textContent = info.title;
        pageBodyEl.textContent = info.body;

        if (animateFlip) {
            rightPage.classList.remove("page-flipping");
            void rightPage.offsetWidth;
            rightPage.classList.add("page-flipping");
        }

        tocItems.forEach((item) => {
            item.classList.toggle("active", Number(item.dataset.page) === pageNum);
        });

        if (bookPages[pageNum]) {
            const k = bookPages[pageNum].key;
            kvPreviewEl.innerHTML = `Key: <code>"${escapeHtml(k)}"</code> &rarr; Value: <code>Page ${pageNum}</code>`;
            pySnippetEl.textContent = `book["${k}"] # ${pageNum}`;
        }

        if (stepText) {
            stepsBadge.textContent = stepText;
            stepsBadge.className = "readout-value " + (modeClass || "");
        }
    }

    tocItems.forEach((item) => {
        item.addEventListener("click", () => {
            if (scanTimer) {
                clearInterval(scanTimer);
                scanTimer = null;
                btnLinear.disabled = false;
            }
            const page = Number(item.dataset.page);
            targetSelect.value = String(page);
            openPage(page, item.dataset.key, "1 Step -- O(1) Constant", "fast", true);
        });
    });

    targetSelect.addEventListener("change", () => {
        if (scanTimer) {
            clearInterval(scanTimer);
            scanTimer = null;
            btnLinear.disabled = false;
        }
        const page = Number(targetSelect.value);
        const info = bookPages[page];
        tocItems.forEach((item) => {
            item.classList.toggle("active", Number(item.dataset.page) === page);
        });
        kvPreviewEl.innerHTML = `Target Key: <code>"${escapeHtml(info.key)}"</code> &rarr; Value: <code>Page ${page}</code>`;
        stepsBadge.textContent = "Ready to search";
        stepsBadge.className = "readout-value";
    });

    btnTocJump.addEventListener("click", () => {
        if (scanTimer) {
            clearInterval(scanTimer);
            scanTimer = null;
            btnLinear.disabled = false;
        }
        const targetPage = Number(targetSelect.value);
        const info = bookPages[targetPage];
        openPage(targetPage, info.key, "1 Step -- O(1) Constant", "fast", true);
    });

    btnLinear.addEventListener("click", () => {
        if (scanTimer) clearInterval(scanTimer);
        const targetPage = Number(targetSelect.value);
        const targetInfo = bookPages[targetPage];
        let current = 78;

        btnLinear.disabled = true;
        openPage(current, targetInfo.key, `Page 78 of ${targetPage}...`, "slow", true);

        scanTimer = setInterval(() => {
            current += 14;
            if (current >= targetPage) {
                clearInterval(scanTimer);
                scanTimer = null;
                btnLinear.disabled = false;
                openPage(targetPage, targetInfo.key, `${targetPage} Pages Checked -- O(n) Linear Scan`, "slow", true);
            } else {
                openPage(current, targetInfo.key, `Scanning Page ${current} / ${targetPage}...`, "slow", false);
            }
        }, 145);
    });
}

/* --------------------------------------------------------------------------
   ACT 2: ANATOMY BLUEPRINT — STUDENT SELF-MADE COLLISION BUILDER
   -------------------------------------------------------------------------- */
function initAct2Anatomy() {
    const board = document.getElementById("anatomy-board");
    const caption = document.getElementById("anatomy-caption");
    const spotBtns = document.querySelectorAll(".spot-btn");
    const keyInput = document.getElementById("anat-key");
    const valInput = document.getElementById("anat-val");
    const slotSelect = document.getElementById("anat-slot");
    const btnInsert = document.getElementById("btn-anatomy-insert");
    const btnReset = document.getElementById("btn-anatomy-reset");

    const spotNotes = {
        all: "<strong>Full Structure:</strong> An array of size 5 holds bucket pointers. Each node stores <em>both</em> the Key and Value so we can distinguish different keys if they share an index.",
        array: "<strong>1. Array Slots (Indices 0–4):</strong> Contiguous memory slots allow instant O(1) jumps once we know the slot index.",
        nodes: "<strong>2. [Key | Value] Nodes:</strong> Storing the key alongside the value is essential—when multiple keys land in the same index, we inspect each node's key to find the right match.",
        chains: "<strong>3. Linked List Pointers:</strong> When a collision happens, new nodes attach at the <em>front (head)</em> of the list in O(1) time without overwriting existing entries.",
    };

    let stepTimers = [];

    function getInitialBuckets() {
        return [[], [{ key: "Alice", value: "Lab A" }], [], [{ key: "Marcus", value: "Lab C" }], []];
    }

    let buckets = getInitialBuckets();

    function clearStepTimers() {
        stepTimers.forEach((t) => clearTimeout(t));
        stepTimers = [];
    }

    function updateSlotDropdownLabels() {
        Array.from(slotSelect.options).forEach((opt) => {
            const idx = Number(opt.value);
            const chain = buckets[idx];
            if (chain.length === 0) {
                opt.textContent = `Index [ ${idx} ] -- Empty`;
            } else {
                const names = chain.map((item) => `"${item.key}"`).join(", ");
                opt.textContent = `Index [ ${idx} ] -- Occupied (${names}) · Will Collide`;
            }
        });
    }

    function setCaption(html, stateClass = "") {
        caption.innerHTML = html;
        caption.className = "anatomy-caption" + (stateClass ? ` ${stateClass}` : "");
    }

    spotBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            spotBtns.forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            const mode = btn.dataset.spot;
            board.className = "ht-blueprint" + (mode !== "all" ? ` spot-${mode}` : "");
            setCaption(spotNotes[mode]);
        });
    });

    btnInsert.addEventListener("click", () => {
        const key = keyInput.value.trim();
        const value = valInput.value.trim() || "Room 101";
        const slotIdx = Number(slotSelect.value);

        if (!key) {
            setCaption("Please enter a Key name first.");
            return;
        }

        clearStepTimers();
        btnInsert.disabled = true;

        const existingChain = buckets[slotIdx];
        const willCollide = existingChain.length > 0;

        renderChainedBoard(board, buckets, { index: slotIdx, type: "found" });
        setCaption(
            `<strong>Step 1 of 3 (Arrival):</strong> Routing <code>("${escapeHtml(key)}", "${escapeHtml(
                value,
            )}")</code> to Array <strong>Index [ ${slotIdx} ]</strong>...`,
        );

        const t1 = setTimeout(() => {
            if (willCollide) {
                const occupant = existingChain[0].key;
                renderChainedBoard(board, buckets, { index: slotIdx, type: "insert" });
                setCaption(
                    `<strong>Step 2 of 3 (Collision Detected):</strong> Index <code>[ ${slotIdx} ]</code> is already occupied by <code>"${escapeHtml(
                        occupant,
                    )}"</code>. Instead of overwriting it, Forward Chaining creates a new linked-list head node.`,
                    "caption-collision",
                );
            } else {
                setCaption(
                    `<strong>Step 2 of 3 (Slot Empty):</strong> Index <code>[ ${slotIdx} ]</code> is currently empty—no collision yet.`,
                    "caption-clean",
                );
            }
        }, 850);

        const t2 = setTimeout(() => {
            buckets[slotIdx].unshift({ key, value });
            renderChainedBoard(board, buckets, {
                index: slotIdx,
                type: willCollide ? "insert" : "found",
                foundKey: willCollide ? undefined : key,
            });
            updateSlotDropdownLabels();

            if (willCollide) {
                setCaption(
                    `<strong>Step 3 of 3 (Chained):</strong> <code>("${escapeHtml(key)}", "${escapeHtml(
                        value,
                    )}")</code> is now the new <strong>HEAD</strong> of Index <code>[ ${slotIdx} ]</code>, pointing to the previous node(s).`,
                    "caption-collision",
                );
            } else {
                setCaption(
                    `<strong>Step 3 of 3 (Placed):</strong> <code>("${escapeHtml(key)}", "${escapeHtml(
                        value,
                    )}")</code> is now stored at Index <code>[ ${slotIdx} ]</code>. Now insert a <em>second</em> key into Index <code>[ ${slotIdx} ]</code> to trigger a collision.`,
                    "caption-clean",
                );
            }

            const samplePairs = [
                { k: "Devon", v: "Lab D" },
                { k: "Sofia", v: "Lab E" },
                { k: "Tariq", v: "Lab F" },
                { k: "Hana", v: "Lab G" },
            ];
            const nextSample = samplePairs[Math.floor(Math.random() * samplePairs.length)];
            keyInput.value = nextSample.k;
            valInput.value = nextSample.v;
            btnInsert.disabled = false;
        }, 1750);

        stepTimers.push(t1, t2);
    });

    btnReset.addEventListener("click", () => {
        clearStepTimers();
        btnInsert.disabled = false;
        buckets = getInitialBuckets();
        keyInput.value = "Priya";
        valInput.value = "Lab B";
        slotSelect.value = "1";
        updateSlotDropdownLabels();
        renderChainedBoard(board, buckets);
        setCaption(
            '<strong>Table Reset:</strong> Index <code>[ 1 ]</code> holds <code>("Alice", "Lab A")</code>. Click <strong>Place into Slot</strong> to collide <code>"Priya"</code> into Index <code>[ 1 ]</code>.',
        );
    });

    updateSlotDropdownLabels();
    renderChainedBoard(board, buckets);
}

/* --------------------------------------------------------------------------
   ACT 3: THE MAGICAL HASH MACHINE (SEQUENTIAL PIPELINE ANIMATION)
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
    const pipeInput = document.getElementById("pipe-input");
    const pipeMath = document.getElementById("pipe-math");
    const pipeMod = document.getElementById("pipe-mod");
    const screenInput = document.getElementById("screen-input");
    const screenMath = document.getElementById("screen-math");
    const screenMod = document.getElementById("screen-mod");
    const machineStatus = document.getElementById("machine-status");
    const arrayGrid = document.getElementById("machine-array-grid");

    let keyMode = "string";
    let buckets = [[], [], [], [], []];
    let machineTimers = [];

    function clearMachineTimers() {
        machineTimers.forEach((t) => clearTimeout(t));
        machineTimers = [];
        [pipeInput, pipeMath, pipeMod].forEach((el) => el.classList.remove("stage-lit"));
    }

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

    function runMachineSequence(info, onComplete) {
        clearMachineTimers();
        btnInsert.disabled = true;
        btnSearch.disabled = true;

        machineBox.classList.add("machine-active");
        screenInput.textContent = info.displayInput;
        screenMath.textContent = "...";
        screenMod.textContent = "...";

        pipeInput.classList.add("stage-lit");
        machineStatus.innerHTML = `<strong>Stage 1:</strong> Feeding key <code>${escapeHtml(
            info.displayInput,
        )}</code> into the Hash Function...`;

        const t1 = setTimeout(() => {
            pipeInput.classList.remove("stage-lit");
            pipeMath.classList.add("stage-lit");
            screenMath.textContent = info.mathText;
            machineStatus.innerHTML = `<strong>Stage 2:</strong> Converting key into integer value (<code>${escapeHtml(
                info.mathText,
            )}</code>)...`;
        }, 650);

        const t2 = setTimeout(() => {
            pipeMath.classList.remove("stage-lit");
            pipeMod.classList.add("stage-lit");
            screenMod.innerHTML = `${info.modText.split("=")[0]}= <strong>${info.index}</strong>`;
            machineStatus.innerHTML = `<strong>Stage 3:</strong> Applying modulo 5 &rarr; Target Array Index is <strong>[ ${info.index} ]</strong>.`;
        }, 1350);

        const t3 = setTimeout(() => {
            pipeMod.classList.remove("stage-lit");
            machineBox.classList.remove("machine-active");
            btnInsert.disabled = false;
            btnSearch.disabled = false;
            onComplete();
        }, 2050);

        machineTimers.push(t1, t2, t3);
    }

    function handleInsert() {
        const info = computeHash(keyInput.value);
        if (!info) {
            machineStatus.innerHTML =
                keyMode === "int" ? "Please enter a valid whole number key." : "Please enter a non-empty text key.";
            return;
        }
        const val = valInput.value.trim() || "Value";

        runMachineSequence(info, () => {
            const chain = buckets[info.index];
            const existingIdx = chain.findIndex((item) => String(item.key) === String(info.normalizedKey));

            if (existingIdx !== -1) {
                chain[existingIdx].value = val;
                machineStatus.innerHTML = `Updated existing key <code>${escapeHtml(
                    info.displayInput,
                )}</code> at <strong>Index ${info.index}</strong>.`;
                renderChainedBoard(arrayGrid, buckets, {
                    index: info.index,
                    type: "found",
                    foundKey: info.normalizedKey,
                });
                return;
            }

            const hadCollision = chain.length > 0;
            chain.unshift({ key: info.normalizedKey, value: val });

            if (hadCollision) {
                machineStatus.innerHTML = `<strong>Collision at Index ${info.index}:</strong> Both keys hashed to <code>${info.index}</code>. Forward Chaining prepended <code>(${escapeHtml(
                    info.displayInput,
                )}, "${escapeHtml(val)}")</code> to the head of the list.`;
            } else {
                machineStatus.innerHTML = `<strong>Inserted:</strong> Routed <code>${escapeHtml(
                    info.displayInput,
                )}</code> straight into empty slot <strong>Index ${info.index}</strong>.`;
            }

            renderChainedBoard(arrayGrid, buckets, { index: info.index, type: "insert" });
        });
    }

    function handleSearch() {
        const info = computeHash(keyInput.value);
        if (!info) return;

        runMachineSequence(info, () => {
            const chain = buckets[info.index];
            const pos = chain.findIndex((item) => String(item.key) === String(info.normalizedKey));

            if (pos !== -1) {
                machineStatus.innerHTML = `<strong>Found in ${pos + 1} node check(s):</strong> Jumped directly to <strong>Index ${
                    info.index
                }</strong> and matched key <code>${escapeHtml(info.displayInput)}</code> &rarr; <strong>"${escapeHtml(
                    chain[pos].value,
                )}"</strong>.`;
                renderChainedBoard(arrayGrid, buckets, {
                    index: info.index,
                    type: "found",
                    foundKey: info.normalizedKey,
                });
            } else {
                machineStatus.innerHTML = `<strong>Not Found:</strong> Hash jumped to <strong>Index ${info.index}</strong> (${chain.length} node(s) checked), but key <code>${escapeHtml(
                    info.displayInput,
                )}</code> is not in the table.`;
                renderChainedBoard(arrayGrid, buckets, { index: info.index, type: "insert" });
            }
        });
    }

    modeBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            clearMachineTimers();
            btnInsert.disabled = false;
            btnSearch.disabled = false;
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
            machineStatus.innerHTML = "Mode switched. Click <strong>Hash &amp; Insert</strong> to trace a key.";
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
            renderChainedBoard(arrayGrid, buckets);
        }
        keyInput.value = "mean";
        valInput.value = "Sasuke Uchiha";
        handleInsert();
    });

    btnReset.addEventListener("click", () => {
        clearMachineTimers();
        btnInsert.disabled = false;
        btnSearch.disabled = false;
        buckets = [[], [], [], [], []];
        renderChainedBoard(arrayGrid, buckets);
        machineStatus.innerHTML = "Table cleared. Enter a key and value above.";
    });

    btnInsert.addEventListener("click", handleInsert);
    btnSearch.addEventListener("click", handleSearch);

    renderChainedBoard(arrayGrid, buckets);
}

/* --------------------------------------------------------------------------
   ACT 4: EXPLAIN -> PROS/CONS -> AUTO-PLAYING COLLISION LAB
   -------------------------------------------------------------------------- */
function initAct4CollisionLab() {
    const techTabs = document.querySelectorAll(".tech-tab");
    const guidePanel = document.getElementById("tech-guide-panel");
    const simStatusPill = document.getElementById("sim-status-pill");
    const simStageTitle = document.getElementById("sim-stage-title");
    const simFormulaGauge = document.getElementById("sim-formula-gauge");
    const simNarration = document.getElementById("sim-narration");
    const simBoard = document.getElementById("sim-board");
    const btnTogglePlay = document.getElementById("sim-toggle-play");
    const btnReplay = document.getElementById("sim-replay");

    const customKeyInput = document.getElementById("sim-custom-key");
    const customValInput = document.getElementById("sim-custom-val");
    const btnCustomInsert = document.getElementById("sim-custom-insert");
    const btnCustomSearch = document.getElementById("sim-custom-search");

    const techniqueDocs = {
        chaining: {
            title: "How Forward Chaining Works",
            formula: "Index = key % 5  |  Insert at HEAD",
            stageTitle: "Auto-Playing Simulation: Forward Chaining (Section 4.4 Fruit Example)",
            explanation:
                "Each array slot stores a pointer to a linked list. When a collision occurs at an index, the new <code>[Key | Value]</code> node is inserted directly at the <strong>beginning (HEAD)</strong> of that slot's linked list, pushing older nodes to the right.",
            pros: [
                "<strong>O(1) Fast Insertion:</strong> Attaching at the head requires zero traversal—just updating two pointers.",
                "<strong>No Table Overflow:</strong> Chains can grow beyond the array size without running out of slots.",
                "<strong>Simple Deletion:</strong> Removing a node from a linked list does not break lookups for other keys.",
            ],
            cons: [
                "<strong>Extra Memory Overhead:</strong> Every entry requires storing a <code>next</code> pointer alongside the key and value.",
                "<strong>Long Chains Slow Search:</strong> If a poor hash function causes many collisions at one slot, search degrades to <code>O(k)</code> traversal.",
                "<strong>Scattered Memory:</strong> Linked list nodes live at non-contiguous heap addresses (weaker CPU cache locality).",
            ],
            backwardNote: {
                title: "Why Not Backward Chaining (Inserting at the Tail)?",
                body: "In <strong>Backward Chaining</strong>, a colliding node is appended to the <em>end (tail)</em> of the linked list instead of the head. Because a standard array bucket only stores a <code>HEAD</code> pointer, inserting at the end forces the algorithm to walk through every existing node in the chain on every single collision—turning insertion from <strong>O(1)</strong> into <strong>O(k)</strong> without making search any faster.",
            },
        },
        linear: {
            title: "How Linear Probing Works",
            formula: "Index = (h(key) + step) % 7   (step = 0, 1, 2, ...)",
            stageTitle: "Auto-Playing Simulation: Linear Probing (7-Slot Array, All Keys Collide at Index 3)",
            explanation:
                "Instead of using linked lists, all items live directly inside the array itself (Open Addressing). If the home index <code>h(key) = key % 7</code> is already occupied, Linear Probing checks the <strong>very next slot (+1)</strong> repeatedly—wrapping around to Index 0 at the end—until it finds an empty slot.",
            pros: [
                "<strong>Zero Pointer Memory:</strong> No linked list nodes or <code>next</code> pointers needed—saves memory.",
                "<strong>High Cache Performance:</strong> Checking adjacent array slots sequentially is extremely fast for modern CPU caches.",
            ],
            cons: [
                "<strong>Primary Clustering:</strong> Colliding keys pile up into long contiguous blocks (as you will see at Indices 3, 4, 5, 6 below), making future insertions and searches slower.",
                "<strong>Fixed Capacity:</strong> Once all array slots are filled, no more items can be inserted without resizing.",
            ],
        },
        double: {
            title: "How Double Hashing Works",
            formula: "Index = (h1(key) + step * h2(key)) % 7",
            stageTitle: "Auto-Playing Simulation: Double Hashing (Custom Jump Stride per Key)",
            explanation:
                "Double Hashing solves Linear Probing's clustering problem by using <strong>two hash functions</strong>. <strong>Hash 1</strong> (<code>h1(key) = key % 7</code>) picks the starting slot. If that slot is full, <strong>Hash 2</strong> (<code>h2(key) = 5 - (key % 5)</code>) calculates a <strong>unique jump size</strong> for that specific key—so colliding keys leap across completely different slots instead of bunching up.",
            pros: [
                "<strong>Eliminates Clustering:</strong> Two keys that collide at the same starting index get different <code>h2(key)</code> jump sizes and scatter evenly.",
                "<strong>Uniform Probe Distribution:</strong> Keeps probe chains short even when the table becomes 70%–80% full.",
            ],
            cons: [
                "<strong>Extra Computation:</strong> Requires evaluating a second hash function whenever a collision occurs.",
                "<strong>Careful Design Required:</strong> The step size <code>h2(key)</code> must never be <code>0</code> and must be coprime to the table size so every slot can be visited.",
            ],
        },
    };

    let activeTech = "chaining";
    let isPaused = false;
    let autoTimers = [];

    // Live table states (so students can also insert/search after or during the demo)
    let chainState = [[], [], [], [], []];
    let openState = new Array(7).fill(null);

    function clearAutoTimers() {
        autoTimers.forEach((t) => clearTimeout(t));
        autoTimers = [];
    }

    function updatePlayButtonUI() {
        if (isPaused) {
            simStatusPill.textContent = "PAUSED";
            simStatusPill.classList.add("paused");
            btnTogglePlay.textContent = "Resume";
        } else {
            simStatusPill.textContent = "AUTO-PLAYING";
            simStatusPill.classList.remove("paused");
            btnTogglePlay.textContent = "Pause";
        }
    }

    function renderGuide(tech) {
        const doc = techniqueDocs[tech];
        simStageTitle.textContent = doc.stageTitle;

        const backwardHtml = doc.backwardNote
            ? `
        <div class="backward-callout">
          <div class="backward-callout-title">${doc.backwardNote.title}</div>
          <p>${doc.backwardNote.body}</p>
        </div>
      `
            : "";

        guidePanel.innerHTML = `
      <div class="tech-how-header">
        <h3>${doc.title}</h3>
        <span class="formula-pill">${doc.formula}</span>
      </div>
      <p class="tech-explanation">${doc.explanation}</p>
      <div class="pros-cons-grid">
        <div class="pc-card pros-card">
          <span class="pc-title">Pros (Advantages)</span>
          <ul class="pc-list">
            ${doc.pros.map((p) => `<li>${p}</li>`).join("")}
          </ul>
        </div>
        <div class="pc-card cons-card">
          <span class="pc-title">Cons (Limitations)</span>
          <ul class="pc-list">
            ${doc.cons.map((c) => `<li>${c}</li>`).join("")}
          </ul>
        </div>
      </div>
      ${backwardHtml}
    `;
    }

    function renderOpenSlots(slots, meta = {}) {
        simBoard.className = "oa-grid";
        simBoard.innerHTML = "";

        slots.forEach((slot, idx) => {
            const card = document.createElement("div");
            card.className = "oa-slot";

            const probeOrder = meta.probed ? meta.probed.indexOf(idx) : -1;
            if (meta.placedIndex === idx) {
                card.classList.add("slot-placed");
            } else if (probeOrder !== -1) {
                card.classList.add("slot-probed");
            }

            const badgeHtml = probeOrder !== -1 ? `<span class="oa-probe-badge">Check #${probeOrder + 1}</span>` : "";

            card.innerHTML = `
        <div class="oa-slot-header">
          <span>Index [ ${idx} ]</span>
          ${badgeHtml}
        </div>
        <div class="oa-content">
          ${slot ? `<span>(${slot.key}, "${escapeHtml(slot.value)}")</span>` : `<span class="oa-empty">Empty</span>`}
        </div>
      `;
            simBoard.appendChild(card);
        });
    }

    /* Build Timeline Frames for Auto-Play */
    function buildAutoFrames(tech) {
        if (tech === "chaining") {
            // Section 4.4 textbook dataset
            const items = [
                { key: 12, val: "Apple" },
                { key: 5, val: "Orange" },
                { key: 17, val: "Banana" },
                { key: 10, val: "Grapes" },
                { key: 22, val: "Watermelon" },
                { key: 15, val: "Pineapple" },
            ];
            const frames = [];
            let working = [[], [], [], [], []];

            frames.push({
                delay: 0,
                narration:
                    "<strong>Step 0 (Start):</strong> Empty 5-slot table using <code>hash(key) = key % 5</code> and <strong>Forward Chaining</strong>.",
                buckets: working.map((c) => [...c]),
                highlight: {},
            });

            items.forEach((item, i) => {
                const idx = item.key % 5;
                const collided = working[idx].length > 0;
                working[idx] = [{ key: item.key, value: item.val }, ...working[idx]];
                frames.push({
                    delay: (i + 1) * 2300,
                    narration: collided
                        ? `<strong>Step ${i + 1} &mdash; Insert (${item.key}, "${item.val}"):</strong> <code>${item.key} % 5 = ${idx}</code>. <strong>Collision at Index ${idx}!</strong> Prepended to the <strong>HEAD</strong> of Index ${idx}'s list in O(1) time.`
                        : `<strong>Step ${i + 1} &mdash; Insert (${item.key}, "${item.val}"):</strong> <code>${item.key} % 5 = ${idx}</code>. Index ${idx} is empty, so it is placed directly at the head.`,
                    buckets: working.map((c) => [...c]),
                    highlight: { index: idx, type: "insert" },
                });
            });
            return frames;
        }

        // For Linear Probing & Double Hashing: 7-slot array where 10, 17, 24, 31 ALL hash to Index 3!
        const demoKeys = [
            { key: 10, val: "Node A" },
            { key: 17, val: "Node B" },
            { key: 24, val: "Node C" },
            { key: 31, val: "Node D" },
        ];
        const size = 7;
        const frames = [];
        let working = new Array(size).fill(null);
        let clock = 0;

        frames.push({
            delay: clock,
            slots: [...working],
            meta: {},
            gauge: {
                h1: "h1(key) = key % 7",
                h2: tech === "linear" ? "Step Rule: +1 slot each check" : "h2(key) = 5 - (key % 5)",
                calc: "Waiting for first key...",
            },
            narration:
                "<strong>Initial Empty Array (Size 7):</strong> Watch what happens when four keys (<code>10, 17, 24, 31</code>) all compute <code>key % 7 = 3</code>.",
        });

        demoKeys.forEach((item, itemIdx) => {
            const start = item.key % size;
            const stride = tech === "linear" ? 1 : 5 - (item.key % 5);
            const probed = [];

            for (let step = 0; step < size; step++) {
                const idx = (start + step * stride) % size;
                probed.push(idx);
                const isFree = working[idx] === null;

                clock += 1650;
                if (!isFree) {
                    frames.push({
                        delay: clock,
                        slots: [...working],
                        meta: { probed: [...probed] },
                        gauge: {
                            h1: `h1(${item.key}) = ${item.key} % 7 = ${start}`,
                            h2: tech === "linear" ? "Step Rule: +1 slot" : `h2(${item.key}) = 5 - (${item.key} % 5) = ${stride}`,
                            calc:
                                tech === "linear"
                                    ? `(${start} + ${step} * 1) % 7 = ${idx} (OCCUPIED)`
                                    : `(${start} + ${step} * ${stride}) % 7 = ${idx} (OCCUPIED)`,
                        },
                        narration: `<strong>Inserting (${item.key}, "${item.val}") &mdash; Check #${
                            step + 1
                        }:</strong> Index <strong>[ ${idx} ]</strong> is occupied by <code>(${
                            working[idx].key
                        }, "${working[idx].value}")</code>. ${
                            tech === "linear"
                                ? "Stepping +1 to the next slot..."
                                : `Jumping forward by h2(${item.key}) = +${stride} slots...`
                        }`,
                    });
                } else {
                    working[idx] = { key: item.key, value: item.val };
                    frames.push({
                        delay: clock,
                        slots: [...working],
                        meta: { probed: [...probed], placedIndex: idx },
                        gauge: {
                            h1: `h1(${item.key}) = ${item.key} % 7 = ${start}`,
                            h2: tech === "linear" ? "Step Rule: +1 slot" : `h2(${item.key}) = 5 - (${item.key} % 5) = ${stride}`,
                            calc:
                                step === 0
                                    ? `Index ${idx} is EMPTY -> Placed immediately!`
                                    : tech === "linear"
                                      ? `(${start} + ${step} * 1) % 7 = ${idx} (EMPTY -> PLACED)`
                                      : `(${start} + ${step} * ${stride}) % 7 = ${idx} (EMPTY -> PLACED)`,
                        },
                        narration:
                            step === 0
                                ? `<strong>Key ${itemIdx + 1}: (${item.key}, "${item.val}"):</strong> <code>${item.key} % 7 = ${idx}</code>. Slot <strong>[ ${idx} ]</strong> is empty, so it lands directly.`
                                : tech === "linear"
                                  ? `<strong>Placed at Index [ ${idx} ]:</strong> Found an open slot after ${
                                        step + 1
                                    } checks. Notice how Indices <code>[${probed.join(", ")}]</code> are forming a contiguous cluster.`
                                  : `<strong>Placed at Index [ ${idx} ]:</strong> Using custom jump stride <code>+${stride}</code>, key <code>${item.key}</code> leaped cleanly to Index <strong>[ ${idx} ]</strong> without piling onto adjacent slots.`,
                    });
                    break;
                }
            }
        });

        return frames;
    }

    function startAutoSimulation(tech) {
        clearAutoTimers();
        activeTech = tech;
        isPaused = false;
        updatePlayButtonUI();
        renderGuide(tech);

        const frames = buildAutoFrames(tech);

        if (tech === "chaining") {
            simFormulaGauge.hidden = true;
            simBoard.className = "ht-blueprint";
        } else {
            simFormulaGauge.hidden = false;
        }

        frames.forEach((frame, idx) => {
            const t = setTimeout(() => {
                simNarration.innerHTML = frame.narration;
                if (tech === "chaining") {
                    chainState = frame.buckets.map((c) => [...c]);
                    renderChainedBoard(simBoard, chainState, frame.highlight);
                } else {
                    openState = [...frame.slots];
                    simFormulaGauge.innerHTML = `
            <div class="gauge-cell">
              <span class="gauge-label">Home Slot (Hash 1)</span>
              <div class="gauge-val">${frame.gauge.h1}</div>
            </div>
            <div class="gauge-cell gauge-jump">
              <span class="gauge-label">${tech === "linear" ? "Probe Step" : "Jump Stride (Hash 2)"}</span>
              <div class="gauge-val">${frame.gauge.h2}</div>
            </div>
            <div class="gauge-cell">
              <span class="gauge-label">Current Probe Calculation</span>
              <div class="gauge-val">${frame.gauge.calc}</div>
            </div>
          `;
                    renderOpenSlots(openState, frame.meta);
                }

                if (idx === frames.length - 1) {
                    simStatusPill.textContent = "DEMO COMPLETE";
                    simStatusPill.classList.add("paused");
                    btnTogglePlay.textContent = "Replay";
                    isPaused = true;
                }
            }, frame.delay);
            autoTimers.push(t);
        });
    }

    /* Tab Switching */
    techTabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            techTabs.forEach((t) => {
                t.classList.remove("active");
                t.setAttribute("aria-selected", "false");
            });
            tab.classList.add("active");
            tab.setAttribute("aria-selected", "true");
            startAutoSimulation(tab.dataset.tech);
        });
    });

    btnTogglePlay.addEventListener("click", () => {
        if (isPaused) {
            startAutoSimulation(activeTech);
        } else {
            clearAutoTimers();
            isPaused = true;
            updatePlayButtonUI();
        }
    });

    btnReplay.addEventListener("click", () => {
        startAutoSimulation(activeTech);
    });

    /* Manual Custom Key Insert / Search inside Act 4 */
    btnCustomInsert.addEventListener("click", () => {
        clearAutoTimers();
        isPaused = true;
        updatePlayButtonUI();

        const key = parseInt(customKeyInput.value, 10);
        if (Number.isNaN(key)) {
            simNarration.innerHTML = "Please enter a valid integer key.";
            return;
        }
        const val = customValInput.value.trim() || "Custom";

        if (activeTech === "chaining") {
            const idx = ((key % 5) + 5) % 5;
            const collided = chainState[idx].length > 0;
            chainState[idx].unshift({ key, value: val });
            simBoard.className = "ht-blueprint";
            renderChainedBoard(simBoard, chainState, { index: idx, type: "insert" });
            simNarration.innerHTML = collided
                ? `<strong>Custom Insert (${key}, "${escapeHtml(
                      val,
                  )}"):</strong> <code>${key} % 5 = ${idx}</code> collided. Prepended to the <strong>HEAD</strong> of Index ${idx}.`
                : `<strong>Custom Insert (${key}, "${escapeHtml(
                      val,
                  )}"):</strong> <code>${key} % 5 = ${idx}</code> placed in empty Index ${idx}.`;
            return;
        }

        const size = 7;
        const start = ((key % size) + size) % size;
        const stride = activeTech === "linear" ? 1 : 5 - (((key % 5) + 5) % 5);
        const probed = [];

        for (let step = 0; step < size; step++) {
            const idx = (start + step * stride) % size;
            probed.push(idx);
            if (openState[idx] === null || openState[idx].key === key) {
                openState[idx] = { key, value: val };
                simFormulaGauge.innerHTML = `
          <div class="gauge-cell">
            <span class="gauge-label">Home Slot (Hash 1)</span>
            <div class="gauge-val">h1(${key}) = ${key} % 7 = ${start}</div>
          </div>
          <div class="gauge-cell gauge-jump">
            <span class="gauge-label">${activeTech === "linear" ? "Probe Step" : "Jump Stride (Hash 2)"}</span>
            <div class="gauge-val">${activeTech === "linear" ? "+1 slot" : `h2(${key}) = 5 - (${key} % 5) = ${stride}`}</div>
          </div>
          <div class="gauge-cell">
            <span class="gauge-label">Probe Path</span>
            <div class="gauge-val">[${probed.join(" -> ")}]</div>
          </div>
        `;
                renderOpenSlots(openState, { probed, placedIndex: idx });
                simNarration.innerHTML = `<strong>Custom Insert (${key}, "${escapeHtml(
                    val,
                )}"):</strong> Probed <code>[${probed.join(" -> ")}]</code> and placed at <strong>Index [ ${idx} ]</strong>.`;
                return;
            }
        }
        simNarration.innerHTML =
            "<strong>Table Full:</strong> All 7 slots are currently occupied. Click <strong>Replay Demo</strong> to reset.";
    });

    btnCustomSearch.addEventListener("click", () => {
        clearAutoTimers();
        isPaused = true;
        updatePlayButtonUI();

        const key = parseInt(customKeyInput.value, 10);
        if (Number.isNaN(key)) return;

        if (activeTech === "chaining") {
            const idx = ((key % 5) + 5) % 5;
            const pos = chainState[idx].findIndex((e) => e.key === key);
            simBoard.className = "ht-blueprint";
            if (pos !== -1) {
                renderChainedBoard(simBoard, chainState, { index: idx, type: "found", foundKey: key });
                simNarration.innerHTML = `<strong>Found:</strong> Jumped to Index <code>${idx}</code> and checked ${
                    pos + 1
                } node(s) to find <code>(${key}, "${escapeHtml(chainState[idx][pos].value)}")</code>.`;
            } else {
                renderChainedBoard(simBoard, chainState, { index: idx, type: "insert" });
                simNarration.innerHTML = `<strong>Not Found:</strong> Key <code>${key}</code> is not in Index <code>${idx}</code>.`;
            }
            return;
        }

        const size = 7;
        const start = ((key % size) + size) % size;
        const stride = activeTech === "linear" ? 1 : 5 - (((key % 5) + 5) % 5);
        const probed = [];

        for (let step = 0; step < size; step++) {
            const idx = (start + step * stride) % size;
            probed.push(idx);
            const slot = openState[idx];
            if (slot === null) {
                renderOpenSlots(openState, { probed });
                simNarration.innerHTML = `<strong>Not Found:</strong> Hit empty slot Index <code>[ ${idx} ]</code> after ${probed.length} check(s).`;
                return;
            }
            if (slot.key === key) {
                renderOpenSlots(openState, { probed, placedIndex: idx });
                simNarration.innerHTML = `<strong>Found in ${probed.length} check(s):</strong> Path <code>[${probed.join(
                    " -> ",
                )}]</code> matched <code>(${key}, "${escapeHtml(slot.value)}")</code> at <strong>Index [ ${idx} ]</strong>.`;
                return;
            }
        }
        simNarration.innerHTML = `<strong>Not Found:</strong> Checked all 7 slots.`;
    });

    // Start Act 4 auto-play immediately for Forward Chaining
    startAutoSimulation("chaining");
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
            integrityBadge.textContent = "VERIFIED MATCH";
            integrityBadge.className = "integrity-pill valid";
        } else {
            integrityBadge.textContent = "TAMPERED (MISMATCH)";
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
