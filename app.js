document.addEventListener('DOMContentLoaded', () => {
    // --- State ---
    let players = JSON.parse(localStorage.getItem('rusi_players')) || [];
    // Ownership: { "cardId": "playerName" }
    let ownership = JSON.parse(localStorage.getItem('rusi_ownership')) || {};
    // Downed Sets: { "value": "playerName" }
    let downedSets = JSON.parse(localStorage.getItem('rusi_downed_sets')) || {};

    const shapes = ['Sanak', 'Denary', 'Bastony', 'Kobbeh'];
    const shapeSymbols = {
        'Sanak': `<svg viewBox="0 0 32 32" class="card-svg"><path d="M16 4C14 4 12.5 5.5 12.5 7.5c0 1.2.6 2.3 1.5 3-2.5 0-4.5 2-4.5 4.5 0 2 1.3 3.6 3 4.2-1.2 1-2 2.5-2 4.3 0 2.5 2 4.5 4.5 4.5.3 0 .6 0 .9-.1-.4.8-.9 1.8-.9 2.6h4c0-.8-.5-1.8-.9-2.6.3 0 .6.1.9.1 2.5 0 4.5-2 4.5-4.5 0-1.8-.8-3.3-2-4.3 1.7-.6 3-2.2 3-4.2 0-2.5-2-4.5-4.5-4.5.9-.7 1.5-1.8 1.5-3C20 5.5 18.5 4 16.4 4z" /></svg>`, // Club
        'Denary': `<svg viewBox="0 0 32 32" class="card-svg"><path d="M16 4L6 16l10 12l10-12z" /></svg>`, // Diamond
        'Bastony': `<svg viewBox="0 0 32 32" class="card-svg"><path d="M16 4c-3.1 7-7.9 9.9-10 12.9-.8 1.1-1.3 2.5-1.3 4.1 0 3.9 3.1 7 7 7 1.4 0 2.8-.4 3.9-1.2.1.8-.4 1.8-.9 2.6H17.3c-.5-.8-1-1.8-.9-2.6 1.1.8 2.5 1.2 3.9 1.2 3.9 0 7-3.1 7-7 0-1.6-.5-3-1.3-4.1-2.1-3-6.9-5.9-10-12.9z" /></svg>`, // Spade
        'Kobbeh': `<svg viewBox="0 0 32 32" class="card-svg"><path d="M16 28l-2.2-2.1C6.1 19 2 15.3 2 10.8 2 7.1 4.9 4.2 8.5 4.2c2.1 0 4.1 1 5.4 2.5 1.4-1.5 3.4-2.5 5.5-2.5 3.6 0 6.6 2.9 6.6 6.6 0 4.5-4.1 8.2-11.8 15.1L16 28z" /></svg>` // Heart
    };
    const values = [
        '1', '2', '3', '4', '5', '6', '7', '8', '9', '10',
        'Girl', 'Boy', 'Seikh'
    ];

    let activeFilter = 'all';

    // --- DOM Elements ---
    const playerNameInput = document.getElementById('player-name-input');
    const addPlayerBtn = document.getElementById('add-player-btn');
    const playerList = document.getElementById('player-list');
    const tableHeaderRow = document.getElementById('table-header-row');
    const tableBody = document.getElementById('table-body');
    const resetBtn = document.getElementById('reset-btn');
    const toast = document.getElementById('toast');
    const filterBtns = document.querySelectorAll('.filter-btn');
    const cardSearch = document.getElementById('card-search');
    const suggestionBox = document.getElementById('suggestion-box');

    const handPreviewSection = document.getElementById('hand-preview-section');
    const previewTitle = document.getElementById('preview-title');
    const playerHandIcons = document.getElementById('player-hand-icons');
    const closePreview = document.getElementById('close-preview');

    // --- Initialization ---
    renderPlayers();
    renderTable();

    // --- Event Listeners ---
    addPlayerBtn.addEventListener('click', addPlayer);
    playerNameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addPlayer();
    });

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeFilter = btn.dataset.shape;
            renderTable();
        });
    });

    cardSearch.addEventListener('input', () => {
        renderTable();
    });

    closePreview.addEventListener('click', () => {
        handPreviewSection.classList.add('hidden');
    });

    resetBtn.addEventListener('click', () => {
        if (confirm('Reset all data? This cannot be undone.')) {
            players = [];
            ownership = {};
            downedSets = {};
            saveState();
            renderPlayers();
            renderTable();
            showToast('All data cleared');
        }
    });

    // --- Functions ---

    function addPlayer() {
        const name = playerNameInput.value.trim();
        if (!name) return;
        if (players.includes(name)) {
            showToast('Player already exists', true);
            return;
        }

        players.push(name);
        playerNameInput.value = '';
        saveState();
        renderPlayers();
        renderTable();
        showToast(`Added player: ${name}`);
    }

    function removePlayer(name) {
        players = players.filter(p => p !== name);
        // Clear ownership for this player
        for (let cardId in ownership) {
            if (ownership[cardId] === name) {
                delete ownership[cardId];
            }
        }
        saveState();
        renderPlayers();
        renderTable();
    }

    function renderPlayers() {
        playerList.innerHTML = '';
        players.forEach(name => {
            const handCount = Object.values(ownership).filter(p => p === name).length;
            const score = Object.values(downedSets).filter(p => p === name).length;

            const chip = document.createElement('div');
            chip.className = 'player-chip';
            chip.style.cursor = 'pointer';
            chip.innerHTML = `
                <div class="player-info-main">
                    <span class="player-name-text">${name}</span>
                    <div class="player-stats">
                        <span class="stat-badge hand" title="Cards in hand">🃏 ${handCount}</span>
                        <span class="stat-badge score" title="Sets downed">🏆 ${score}</span>
                    </div>
                </div>
                <button class="remove-chip" onclick="event.stopPropagation(); window.removePlayer('${name}')">×</button>
            `;
            chip.addEventListener('click', () => showHand(name));
            playerList.appendChild(chip);
        });
    }

    function showHand(playerName) {
        handPreviewSection.classList.remove('hidden');
        previewTitle.textContent = `${playerName}'s Cards`;
        playerHandIcons.innerHTML = '';

        const playerCards = Object.keys(ownership).filter(id => ownership[id] === playerName);
        const playerSets = Object.keys(downedSets).filter(val => downedSets[val] === playerName);

        if (playerCards.length === 0 && playerSets.length === 0) {
            playerHandIcons.innerHTML = '<p class="hint">No cards or sets yet.</p>';
            return;
        }

        // Current Hand
        if (playerCards.length > 0) {
            const handTitle = document.createElement('h3');
            handTitle.textContent = 'In Hand';
            playerHandIcons.appendChild(handTitle);

            const handGrid = document.createElement('div');
            handGrid.className = 'mini-hand-grid';
            playerCards.forEach(id => {
                const [val, shape] = id.split('-');
                const card = document.createElement('div');
                card.className = 'hand-card';
                card.innerHTML = `
                    <span class="card-num">${val}</span>
                    <span class="card-shape" style="color: var(--card-${shape.toLowerCase()})">
                        ${shapeSymbols[shape]}
                    </span>
                `;
                handGrid.appendChild(card);
            });
            playerHandIcons.appendChild(handGrid);
        }

        // Downed Sets
        if (playerSets.length > 0) {
            const setsTitle = document.createElement('h3');
            setsTitle.textContent = 'Completed Sets';
            playerHandIcons.appendChild(setsTitle);

            const setsGrid = document.createElement('div');
            setsGrid.className = 'mini-hand-grid';
            playerSets.forEach(val => {
                const card = document.createElement('div');
                card.className = 'hand-card set-card';
                card.innerHTML = `
                    <span class="card-num">${val}</span>
                    <div class="all-shapes-preview">
                        ${Object.values(shapeSymbols).join('')}
                    </div>
                `;
                setsGrid.appendChild(card);
            });
            playerHandIcons.appendChild(setsGrid);
        }

        handPreviewSection.scrollIntoView({ behavior: 'smooth' });
    }

    // Expose removePlayer to window for the onclick handler
    window.removePlayer = removePlayer;

    function renderTable() {
        // Render Header
        tableHeaderRow.innerHTML = '<th class="sticky-col">Card / Shape</th>';
        players.forEach(name => {
            const th = document.createElement('th');
            th.textContent = name;
            tableHeaderRow.appendChild(th);
        });

        tableBody.innerHTML = '';
        suggestionBox.innerHTML = '';
        let suggestions = [];

        const searchTerm = cardSearch.value.toLowerCase().trim();

        values.forEach(val => {
            if (searchTerm && !val.toLowerCase().includes(searchTerm)) return;

            // Check if this set is already downed
            if (downedSets[val]) {
                const row = document.createElement('tr');
                row.className = 'downed-set-row';
                row.innerHTML = `
                    <td class="sticky-col"><div class="card-val-big burned">${val}</div></td>
                    <td colspan="${players.length}" class="set-captured-msg">
                        Captured by <strong>${downedSets[val]}</strong> 🏆
                        <button class="undo-btn" onclick="window.undoSet('${val}')">Undo</button>
                    </td>
                `;
                tableBody.appendChild(row);
                return;
            }

            let setOwner = null;
            let almostOwners = [];

            players.forEach(p => {
                const count = shapes.filter(s => ownership[`${val}-${s}`] === p).length;
                if (count === 4) setOwner = p;
                if (count === 3) {
                    almostOwners.push(p);
                    const missingShape = shapes.find(s => ownership[`${val}-${s}`] !== p);
                    suggestions.push(`<div class="suggestion-item"><strong>${p}</strong> needs <strong>${missingShape} ${val}</strong>!</div>`);
                }
            });

            // Compact Row for each value
            const row = document.createElement('tr');
            if (setOwner) row.classList.add('set-complete-row');
            else if (almostOwners.length > 0) row.classList.add('almost-complete-row');

            // Label
            const labelCell = document.createElement('td');
            labelCell.className = 'sticky-col';
            labelCell.innerHTML = `
                <div class="card-val-big">${val}</div>
                ${setOwner ? `<button class="down-btn" onclick="window.downSet('${val}', '${setOwner}')">DOWN SET</button>` : ''}
            `;
            row.appendChild(labelCell);

            // Per Player Shapes
            players.forEach(playerName => {
                const cell = document.createElement('td');
                cell.className = 'shape-group-cell';
                cell.setAttribute('data-player', playerName); // For mobile labels

                const grid = document.createElement('div');
                grid.className = 'mini-shape-grid';

                shapes.forEach(shape => {
                    const cardId = `${val}-${shape}`;
                    const icon = document.createElement('div');
                    icon.className = 'shape-toggle-icon';
                    if (ownership[cardId] === playerName) icon.classList.add('active');
                    else if (ownership[cardId] && ownership[cardId] !== playerName) icon.classList.add('owned-by-other');

                    icon.innerHTML = shapeSymbols[shape];
                    icon.title = `${shape} ${val}`;
                    icon.style.color = ownership[cardId] === playerName ? `var(--card-${shape.toLowerCase()})` : 'rgba(255,255,255,0.1)';

                    icon.addEventListener('click', () => toggleOwnership(cardId, playerName));
                    grid.appendChild(icon);
                });

                cell.appendChild(grid);
                row.appendChild(cell);
            });

            tableBody.appendChild(row);
        });

        if (suggestions.length > 0) {
            suggestionBox.classList.remove('hidden');
            suggestionBox.innerHTML = '<strong>Intelligence Tips:</strong><br>' + suggestions.join('');
        } else {
            suggestionBox.classList.add('hidden');
        }
    }

    function toggleOwnership(cardId, playerName) {
        if (ownership[cardId] === playerName) {
            // Already owned by this player, remove it
            delete ownership[cardId];
        } else {
            // Assign to this player (overwrites whoever had it before, satisfying "must be different")
            ownership[cardId] = playerName;
        }

        saveState();
        renderTable();
        renderPlayers(); // Update stats
    }

    function downSet(val, playerName) {
        // Remove individual cards from ownership
        shapes.forEach(s => delete ownership[`${val}-${s}`]);
        // Add to downed sets
        downedSets[val] = playerName;

        saveState();
        renderTable();
        renderPlayers();
        showToast(`Set ${val} downed for ${playerName}!`);
    }

    function undoSet(val) {
        const owner = downedSets[val];
        delete downedSets[val];
        // Put back in hand? Let's give them back to the owner
        shapes.forEach(s => ownership[`${val}-${s}`] = owner);

        saveState();
        renderTable();
        renderPlayers();
    }

    window.downSet = downSet;
    window.undoSet = undoSet;

    function saveState() {
        localStorage.setItem('rusi_players', JSON.stringify(players));
        localStorage.setItem('rusi_ownership', JSON.stringify(ownership));
        localStorage.setItem('rusi_downed_sets', JSON.stringify(downedSets));
    }

    function showToast(msg, isError = false) {
        toast.textContent = msg;
        toast.className = 'toast';
        toast.classList.remove('hidden');

        setTimeout(() => {
            toast.classList.add('hidden');
        }, 3000);
    }
});
