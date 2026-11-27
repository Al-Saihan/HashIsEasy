/* ==========================================================================
   CHAPTER 4 VISUAL LAB — INTERACTIVE ENGINE
   Pure Vanilla JS · Zero Dependencies · Deliberate Step-by-Step Pacing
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
        79: {
            key: "4.2 Structure of Hashtable",
            title: "4.2 Structure of Hashtable",
            body: 'A hash function converts any key (like "name") into an integer index inside a fixed-size array. Both Key and Value are stored together so different keys that land in the same slot can still be distinguished.',
        },
        80: {
            key: "4.3 Collision Handle",
            title: "4.3 Collision Handle",
            body: "When two keys hash to the same index, a Collision happens. Forward Chaining attaches a linked list to each index and inserts new colliding pairs at the front (head) for fast O(1) insertion.",
        },
        81: {
            key: "4.4 Hashtable Example",
            title: "4.4 Hashtable Example",
            body: "Using hash(key) = key % 5, inserting 12, 5, 17, 10, 22, and 15 demonstrates collisions at indices 2 and 0. Forward chaining links colliding items cleanly without overwriting existing data.",
        },
        82: {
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

    // Clicking a ToC row selects it in the dropdown and jumps in O(1)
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

    // Changing dropdown updates preview and resets readout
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

    // Hash Table / ToC O(1) Lookup button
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

    // Linear Search O(n) Page-by-Page Scan (slowed down for easy tracking)
    btnLinear.addEventListener("click", () => {
        if (scanTimer) clearInterval(scanTimer);
        const targetPage = Number(targetSelect.value);
        const targetInfo = bookPages[targetPage];
        let current = 1;
        let steps = 0;

        btnLinear.disabled = true;
        openPage(current, targetInfo.key, `Page 1 of ${targetPage}...`, "slow", true);

        scanTimer = setInterval(() => {
            steps += 1;
            // Step by 3 pages per tick so all ~80 pages take ~3.8 seconds — slow enough to watch clearly
            current += 3;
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

        // Phase 1: Highlight target slot arrival
        renderChainedBoard(board, buckets, { index: slotIdx, type: "found" });
        setCaption(
            `<strong>Step 1 of 3 (Arrival):</strong> Routing <code>("${escapeHtml(key)}", "${escapeHtml(
                value,
            )}")</code> to Array <strong>Index [ ${slotIdx} ]</strong>...`,
        );

        // Phase 2: Announce collision or empty slot check (after 750ms)
        const t1 = setTimeout(() => {
            if (willCollide) {
                const occupant = existingChain[0].key;
                renderChainedBoard(board, buckets, { index: slotIdx, type: "insert" });
                setCaption(
                    `<strong>Step 2 of 3 (Collision Detected!):</strong> Index <code>[ ${slotIdx} ]</code> is already occupied by <code>"${escapeHtml(
                        occupant,
                    )}"</code>! Instead of overwriting it, Forward Chaining creates a new linked-list head node.`,
                    "caption-collision",
                );
            } else {
                setCaption(
                    `<strong>Step 2 of 3 (Slot Empty):</strong> Index <code>[ ${slotIdx} ]</code> is currently empty—no collision yet!`,
                    "caption-clean",
                );
            }
        }, 750);

        // Phase 3: Prepend node onto linked list (after 1600ms)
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
                    `<strong>Step 3 of 3 (Chained!):</strong> <code>("${escapeHtml(key)}", "${escapeHtml(
                        value,
                    )}")</code> is now the new <strong>HEAD</strong> of Index <code>[ ${slotIdx} ]</code>, pointing to the previous node(s). Try adding another item to Index <code>[ ${slotIdx} ]</code> to grow the chain!`,
                    "caption-collision",
                );
            } else {
                setCaption(
                    `<strong>Step 3 of 3 (Placed):</strong> <code>("${escapeHtml(key)}", "${escapeHtml(
                        value,
                    )}")</code> is now stored at Index <code>[ ${slotIdx} ]</code>. Now insert a <em>second</em> key into Index <code>[ ${slotIdx} ]</code> to trigger a collision!`,
                    "caption-clean",
                );
            }

            // Suggest next sample values so student can keep clicking effortlessly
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
        }, 1650);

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
            '<strong>Table Reset:</strong> Index <code>[ 1 ]</code> holds <code>("Alice", "Lab A")</code>. Click <strong>Place into Slot</strong> to collide <code>"Priya"</code> into Index <code>[ 1 ]</code>!',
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

    let keyMode = "string"; // "string" | "int"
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

        // Stage 1: Input Key
        pipeInput.classList.add("stage-lit");
        machineStatus.innerHTML = `<strong>Stage 1:</strong> Feeding key <code>${escapeHtml(
            info.displayInput,
        )}</code> into the Hash Function...`;

        // Stage 2: Integer Conversion
        const t1 = setTimeout(() => {
            pipeInput.classList.remove("stage-lit");
            pipeMath.classList.add("stage-lit");
            screenMath.textContent = info.mathText;
            machineStatus.innerHTML = `<strong>Stage 2:</strong> Converting key into integer value (<code>${escapeHtml(
                info.mathText,
            )}</code>)...`;
        }, 600);

        // Stage 3: Modulo Table Size
        const t2 = setTimeout(() => {
            pipeMath.classList.remove("stage-lit");
            pipeMod.classList.add("stage-lit");
            screenMod.innerHTML = `${info.modText.split("=")[0]}= <strong>${info.index}</strong>`;
            machineStatus.innerHTML = `<strong>Stage 3:</strong> Applying modulo 5 &rarr; Target Array Index is <strong>[ ${info.index} ]</strong>!`;
        }, 1250);

        // Stage 4: Execute Table Action
        const t3 = setTimeout(() => {
            pipeMod.classList.remove("stage-lit");
            machineBox.classList.remove("machine-active");
            btnInsert.disabled = false;
            btnSearch.disabled = false;
            onComplete();
        }, 1900);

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
                machineStatus.innerHTML = `<strong>Collision at Index ${info.index}!</strong> Both keys hashed to <code>${info.index}</code>. Forward Chaining prepended <code>(${escapeHtml(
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
   ACT 4A: SECTION 4.4 TEXTBOOK WALKTHROUGH (2.8s SLOW AUTO-PLAY)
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
                '<strong>Step 1 &mdash; Insert (Key: 12, Value: "Apple"):</strong> <code>12 % 5 = 2</code>. Index 2 is empty, so <code>(12, "Apple")</code> is stored directly at Index 2.',
            highlight: { index: 2, type: "insert" },
            buckets: [[], [], [{ key: 12, value: "Apple" }], [], []],
        },
        {
            label: "Step 2",
            narration:
                '<strong>Step 2 &mdash; Insert (Key: 5, Value: "Orange"):</strong> <code>5 % 5 = 0</code>. Index 0 is empty, so <code>(5, "Orange")</code> is stored at Index 0.',
            highlight: { index: 0, type: "insert" },
            buckets: [[{ key: 5, value: "Orange" }], [], [{ key: 12, value: "Apple" }], [], []],
        },
        {
            label: "Step 3",
            narration:
                '<strong>Step 3 &mdash; Insert (Key: 17, Value: "Banana"):</strong> <code>17 % 5 = 2</code>. <strong>Collision at Index 2!</strong> Using Forward Chaining, <code>(17, "Banana")</code> is inserted at the <em>beginning</em> of Index 2\'s linked list.',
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
                '<strong>Step 4 &mdash; Insert (Key: 10, Value: "Grapes"):</strong> <code>10 % 5 = 0</code>. <strong>Collision at Index 0!</strong> <code>(10, "Grapes")</code> is prepended to the head of Index 0\'s list.',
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
                '<strong>Step 5 &mdash; Insert (Key: 22, Value: "Watermelon"):</strong> <code>22 % 5 = 2</code>. <strong>Collision at Index 2!</strong> <code>(22, "Watermelon")</code> becomes the new head of Index 2\'s chain.',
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
                '<strong>Step 6 &mdash; Insert (Key: 15, Value: "Pineapple"):</strong> <code>15 % 5 = 0</code>. <strong>Collision at Index 0!</strong> <code>(15, "Pineapple")</code> becomes the head of Index 0\'s chain. All 6 entries are preserved without overwriting.',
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
            btnPlay.textContent = "Auto Play";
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
        btnPlay.textContent = "Pause";
        playTimer = setInterval(() => {
            if (currentStep < steps.length - 1) {
                renderStep(currentStep + 1);
            } else {
                stopAutoPlay();
            }
        }, 2800);
    });

    renderStep(0);
}

/* --------------------------------------------------------------------------
   ACT 4B: 3-METHOD COLLISION SANDBOX (SLOW STEP-BY-STEP PROBE ANIMATION)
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
    let probeTimers = [];

    function clearProbeTimers() {
        probeTimers.forEach((t) => clearTimeout(t));
        probeTimers = [];
    }

    function createEmptyChainTable(n) {
        return Array.from({ length: n }, () => []);
    }

    function resetTables() {
        clearProbeTimers();
        size = parseInt(sizeSelect.value, 10);
        chainTable = createEmptyChainTable(size);
        openTable = new Array(size).fill(null);
        renderSandbox();
    }

    function h1(key) {
        return ((key % size) + size) % size;
    }

    function h2(key) {
        const modBase = size - 1;
        let step = 1 + (((key % modBase) + modBase) % modBase);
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

    function animateProbePath(probedIndices, onFinish) {
        clearProbeTimers();
        probedIndices.forEach((_, stepIdx) => {
            const t = setTimeout(() => {
                const partial = probedIndices.slice(0, stepIdx + 1);
                const isLast = stepIdx === probedIndices.length - 1;
                if (!isLast) {
                    banner.innerHTML = `Probing Index <strong>[ ${probedIndices[stepIdx]} ]</strong>... Occupied! Checking next slot...`;
                    renderSandbox({ probed: partial });
                } else {
                    onFinish(partial);
                }
            }, stepIdx * 520);
            probeTimers.push(t);
        });
    }

    function insertItem(rawKey, rawVal, instant = false) {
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
                ? `<strong>Forward Chaining:</strong> <code>${key} % ${size} = ${startIdx}</code> collided. Prepended <code>(${key}, "${escapeHtml(
                      value,
                  )}")</code> to head of Index ${startIdx}.`
                : `<strong>Inserted:</strong> <code>${key} % ${size} = ${startIdx}</code> placed into empty slot Index ${startIdx}.`;
            renderSandbox({ index: startIdx, type: "insert" });
            return;
        }

        // Open Addressing: Linear Probing OR Double Hashing
        const stride = method === "linear" ? 1 : h2(key);
        const probed = [];
        let targetIdx = -1;

        for (let step = 0; step < size; step++) {
            const idx = (startIdx + step * stride) % size;
            probed.push(idx);
            if (openTable[idx] === null || openTable[idx].key === key) {
                targetIdx = idx;
                break;
            }
        }

        const finalizeInsert = () => {
            if (targetIdx !== -1) {
                openTable[targetIdx] = { key, value };
                if (probed.length === 1) {
                    banner.innerHTML = `<strong>Direct Hit:</strong> Dial 1 computed <code>${key} % ${size} = ${startIdx}</code>. Slot ${startIdx} was empty.`;
                } else if (method === "linear") {
                    banner.innerHTML = `<strong>Linear Probing:</strong> Index <code>${startIdx}</code> was full. Stepped <code>+1</code> slot at a time along path <code>[${probed.join(
                        " -> ",
                    )}]</code> and landed at <strong>Index ${targetIdx}</strong>.`;
                } else {
                    banner.innerHTML = `<strong>Double Hashing (Two-Dial Leap):</strong> Dial 1 hit collision at <code>${startIdx}</code>. Dial 2 calculated custom jump stride <code>h2(${key}) = ${stride}</code>, leaping along <code>[${probed.join(
                        " -> ",
                    )}]</code> to land at <strong>Index ${targetIdx}</strong>.`;
                }
                renderSandbox({ probed, placedIndex: targetIdx });
            } else {
                banner.innerHTML = `<strong>Table Full:</strong> Probed all ${size} slots <code>[${probed.join(
                    " -> ",
                )}]</code> without finding an open slot.`;
                renderSandbox({ probed });
            }
        };

        if (instant) {
            finalizeInsert();
        } else {
            animateProbePath(probed, finalizeInsert);
        }
    }

    function searchItem(rawKey) {
        const key = parseInt(rawKey, 10);
        if (Number.isNaN(key)) return;
        const startIdx = h1(key);

        if (method === "chaining") {
            const chain = chainTable[startIdx];
            const pos = chain.findIndex((e) => e.key === key);
            if (pos !== -1) {
                banner.innerHTML = `<strong>Found:</strong> Jumped to Index <code>${startIdx}</code> and traversed ${
                    pos + 1
                } node(s) to find <code>(${key}, "${escapeHtml(chain[pos].value)}")</code>.`;
                renderSandbox({ index: startIdx, type: "found", foundKey: key });
            } else {
                banner.innerHTML = `<strong>Not Found:</strong> Key <code>${key}</code> is not at Index <code>${startIdx}</code>.`;
                renderSandbox({ index: startIdx, type: "insert" });
            }
            return;
        }

        const stride = method === "linear" ? 1 : h2(key);
        const probed = [];
        let foundIdx = -1;

        for (let step = 0; step < size; step++) {
            const idx = (startIdx + step * stride) % size;
            probed.push(idx);
            const slot = openTable[idx];
            if (slot === null) break;
            if (slot.key === key) {
                foundIdx = idx;
                break;
            }
        }

        animateProbePath(probed, () => {
            if (foundIdx !== -1) {
                banner.innerHTML = `<strong>Found in ${probed.length} probe(s):</strong> Path <code>[${probed.join(
                    " -> ",
                )}]</code> located <code>(${key}, "${escapeHtml(
                    openTable[foundIdx].value,
                )}")</code> at <strong>Index ${foundIdx}</strong>.`;
                renderSandbox({ probed, placedIndex: foundIdx });
            } else {
                banner.innerHTML = `<strong>Not Found:</strong> Stopped after ${probed.length} probe(s) along <code>[${probed.join(
                    " -> ",
                )}]</code>.`;
                renderSandbox({ probed });
            }
        });
    }

    methodCards.forEach((card) => {
        card.addEventListener("click", () => {
            methodCards.forEach((c) => c.classList.remove("active"));
            card.classList.add("active");
            method = card.dataset.method;
            resetTables();
            banner.innerHTML =
                method === "double"
                    ? "<strong>Double Hashing Active:</strong> Dial 1 computes <code>key % size</code>; if occupied, Dial 2 computes a custom jump stride so colliding keys leap across different paths."
                    : `Switched to <strong>${card.querySelector("strong").textContent}</strong>. Insert keys or click <strong>Load Book Fruits</strong>.`;
        });
    });

    sizeSelect.addEventListener("change", resetTables);

    btnInsert.addEventListener("click", () => insertItem(keyInput.value, valInput.value, false));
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
        bookItems.forEach((it) => insertItem(it.key, it.val, true));
        banner.innerHTML = `Loaded 5 book fruit pairs using <strong>${
            method === "chaining" ? "Forward Chaining" : method === "linear" ? "Linear Probing" : "Double Hashing"
        }</strong>. Now insert <code>15</code> ("Pineapple") to watch the collision step by step.`;
        keyInput.value = "15";
        valInput.value = "Pineapple";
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
