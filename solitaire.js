/**
 * solitaire.js - Complete Klondike Solitaire Engine with Sound Effects
 * Desktop-first: mouse drag-and-drop, double-click auto-move
 */

// ==========================================
// 🔊 SOUND MANAGER (Web Audio API)
// ==========================================
const SoundManager = {
    ctx: null,
    
    init() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        }
        // Browser modern membutuhkan interaksi user untuk mengaktifkan audio
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    },

    playFlip() {
        this.init();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(800, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(300, this.ctx.currentTime + 0.05);
        gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.05);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.05);
    },

    playSlide() {
        this.init();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(200, this.ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.1);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.1);
    },

    playPlace() {
        this.init();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(600, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(900, this.ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.15);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.15);
    },

    playError() {
        this.init();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, this.ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(100, this.ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.1);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.1);
    },

    playWin() {
        this.init();
        // Arpeggio C Major (C5, E5, G5, C6, E6)
        const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51];
        notes.forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.value = freq;
            const startTime = this.ctx.currentTime + i * 0.12;
            gain.gain.setValueAtTime(0, startTime);
            gain.gain.linearRampToValueAtTime(0.25, startTime + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.6);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(startTime);
            osc.stop(startTime + 0.6);
        });
    }
};

// ==========================================
// 🃏 SOLITAIRE GAME ENGINE
// ==========================================
const SolitaireGame = {
    stock: [],
    waste: [],
    foundations: [[], [], [], []],
    tableau: [[], [], [], [], [], [], []],
    moves: 0,
    score: 0,
    startTime: null,
    timerInterval: null,
    options: null,
    history: [],
    draggedCards: [],
    dragSource: null,
    drawCount: 1,
    maxPasses: 3,
    currentPass: 0,

    SUITS: ['hearts', 'diamonds', 'clubs', 'spades'],
    RANKS: ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'],

    start(options) {
        this.options = options;
        this.moves = 0;
        this.score = 0;
        this.history = [];
        this.drawCount = options.rules === 'draw3' ? 3 : 1;
        this.maxPasses = options.rules === 'easy' ? Infinity : 3;
        this.currentPass = 0;

        document.body.className = `bg-dark text-light cardset-${options.cardSet}`;
        document.getElementById('undoBtn').disabled = !['undo', 'both'].includes(options.strategy);
        document.getElementById('hintBtn').style.display = ['none', 'undo'].includes(options.strategy) ? 'none' : 'inline-block';

        this.createDeck();
        this.shuffleDeck();
        this.dealCards();
        this.render();
        this.startTimer();
        this.bindControls();
        this.updateStats();
        
        // Play start sound
        SoundManager.playPlace();
    },

    createDeck() {
        this.stock = [];
        this.SUITS.forEach(suit => {
            this.RANKS.forEach((rank, idx) => {
                this.stock.push({
                    suit, rank, value: idx, faceUp: false, id: `${rank}-${suit}`
                });
            });
        });
    },

    shuffleDeck() {
        for (let i = this.stock.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.stock[i], this.stock[j]] = [this.stock[j], this.stock[i]];
        }
    },

    dealCards() {
        this.foundations = [[], [], [], []];
        this.tableau = [[], [], [], [], [], [], []];
        this.waste = [];
        for (let col = 0; col < 7; col++) {
            for (let row = 0; row <= col; row++) {
                const card = this.stock.pop();
                card.faceUp = (row === col);
                this.tableau[col].push(card);
            }
        }
    },

    render() {
        this.renderStock();
        this.renderWaste();
        this.renderFoundations();
        this.renderTableau();
    },

    renderStock() {
        const stockEl = document.getElementById('stock');
        stockEl.innerHTML = '';
        stockEl.classList.toggle('empty', this.stock.length === 0);
        if (this.stock.length > 0) {
            const card = this.createCardElement(this.stock[this.stock.length - 1], false);
            stockEl.appendChild(card);
        }
    },

    renderWaste() {
        const wasteEl = document.getElementById('waste');
        wasteEl.innerHTML = '';
        const visible = this.waste.slice(-this.drawCount);
        visible.forEach((card, idx) => {
            const el = this.createCardElement(card, true);
            el.style.left = `${idx * 20}px`;
            el.style.zIndex = idx;
            if (idx === visible.length - 1) {
                this.makeDraggable(el, card, { type: 'waste', index: this.waste.indexOf(card) });
                el.addEventListener('dblclick', () => this.autoMoveToFoundation(card, { type: 'waste' }));
            }
            wasteEl.appendChild(el);
        });
    },

    renderFoundations() {
        for (let i = 0; i < 4; i++) {
            const fEl = document.getElementById(`foundation-${i}`);
            fEl.innerHTML = '';
            if (this.foundations[i].length > 0) {
                const card = this.foundations[i][this.foundations[i].length - 1];
                const el = this.createCardElement(card, true);
                this.makeDraggable(el, card, { type: 'foundation', index: i });
                fEl.appendChild(el);
            }
        }
    },

    renderTableau() {
        for (let col = 0; col < 7; col++) {
            const tEl = document.getElementById(`tableau-${col}`);
            tEl.innerHTML = '';
            this.tableau[col].forEach((card, idx) => {
                const el = this.createCardElement(card, card.faceUp);
                el.style.top = `${idx * 25}px`;
                el.style.zIndex = idx;
                if (card.faceUp) {
                    this.makeDraggable(el, card, { type: 'tableau', col, row: idx });
                    el.addEventListener('dblclick', () => this.autoMoveToFoundation(card, { type: 'tableau', col }));
                } else if (idx === this.tableau[col].length - 1) {
                    el.addEventListener('click', () => this.flipCard(col));
                }
                tEl.appendChild(el);
            });
        }
    },

    createCardElement(card, faceUp) {
        const div = document.createElement('div');
        div.className = `card ${this.isRed(card.suit) ? 'red' : 'black'}`;
        div.dataset.id = card.id;
        if (faceUp) {
            const symbol = this.getSuitSymbol(card.suit);
            div.innerHTML = `
                <div class="card-face">
                    <div class="card-corner top">
                        <span class="card-rank">${card.rank}</span>
                        <span class="card-suit-small">${symbol}</span>
                    </div>
                    <span class="card-suit-center">${symbol}</span>
                    <div class="card-corner bottom">
                        <span class="card-rank">${card.rank}</span>
                        <span class="card-suit-small">${symbol}</span>
                    </div>
                </div>`;
        } else {
            div.innerHTML = `<div class="card-back"></div>`;
        }
        return div;
    },

    getSuitSymbol(suit) {
        return { hearts: '♥', diamonds: '♦', clubs: '♣', spades: '♠' }[suit];
    },

    isRed(suit) {
        return suit === 'hearts' || suit === 'diamonds';
    },

    makeDraggable(el, card, source) {
        el.setAttribute('draggable', 'false');
        el.addEventListener('mousedown', (e) => this.onDragStart(e, card, source, el));
    },

    onDragStart(e, card, source, el) {
        if (e.button !== 0) return;
        e.preventDefault();
        this.dragSource = source;
        this.draggedCards = [card];

        if (source.type === 'tableau') {
            const col = this.tableau[source.col];
            const startIdx = col.indexOf(card);
            this.draggedCards = col.slice(startIdx);
        }

        this.dragGhost = document.createElement('div');
        this.dragGhost.style.position = 'fixed';
        this.dragGhost.style.zIndex = 10000;
        this.dragGhost.style.pointerEvents = 'none';

        this.draggedCards.forEach((c, idx) => {
            const cardEl = this.createCardElement(c, true);
            cardEl.style.position = 'relative';
            cardEl.style.top = `${idx * 25}px`;
            cardEl.classList.add('dragging');
            this.dragGhost.appendChild(cardEl);
        });

        this.dragGhost.style.left = `${e.clientX - 50}px`;
        this.dragGhost.style.top = `${e.clientY - 20}px`;
        document.body.appendChild(this.dragGhost);

        this.mouseMoveHandler = (ev) => this.onDragMove(ev);
        this.mouseUpHandler = (ev) => this.onDragEnd(ev);
        document.addEventListener('mousemove', this.mouseMoveHandler);
        document.addEventListener('mouseup', this.mouseUpHandler);
    },

    onDragMove(e) {
        if (!this.dragGhost) return;
        this.dragGhost.style.left = `${e.clientX - 50}px`;
        this.dragGhost.style.top = `${e.clientY - 20}px`;
        document.querySelectorAll('.drop-target').forEach(el => el.classList.remove('drop-target'));
        const target = this.getDropTargetAt(e.clientX, e.clientY);
        if (target) target.classList.add('drop-target');
    },

    onDragEnd(e) {
        document.removeEventListener('mousemove', this.mouseMoveHandler);
        document.removeEventListener('mouseup', this.mouseUpHandler);
        document.querySelectorAll('.drop-target').forEach(el => el.classList.remove('drop-target'));

        if (this.dragGhost) {
            this.dragGhost.remove();
            this.dragGhost = null;
        }

        const targetEl = this.getDropTargetAt(e.clientX, e.clientY);
        if (targetEl) {
            const targetInfo = this.getTargetInfo(targetEl);
            if (targetInfo && this.canDrop(this.draggedCards, targetInfo)) {
                this.executeMove(this.dragSource, targetInfo, this.draggedCards);
            } else {
                SoundManager.playError(); // 🔊 Invalid drop sound
            }
        } else {
            SoundManager.playError(); // 🔊 Dropped in empty space
        }

        this.draggedCards = [];
        this.dragSource = null;
    },

    getDropTargetAt(x, y) {
        const targets = document.querySelectorAll('.foundation-slot, .tableau-column, .waste-slot');
        for (const t of targets) {
            const r = t.getBoundingClientRect();
            if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) {
                return t;
            }
        }
        return null;
    },

    getTargetInfo(el) {
        if (el.classList.contains('foundation-slot')) {
            return { type: 'foundation', index: parseInt(el.id.split('-')[1]) };
        } else if (el.classList.contains('tableau-column')) {
            return { type: 'tableau', col: parseInt(el.id.split('-')[1]) };
        }
        return null;
    },

    canDrop(cards, target) {
        if (target.type === 'foundation') {
            if (cards.length !== 1) return false;
            const card = cards[0];
            const foundation = this.foundations[target.index];
            if (foundation.length === 0) {
                return card.rank === 'A' && this.SUITS[target.index] === card.suit;
            }
            const top = foundation[foundation.length - 1];
            return top.suit === card.suit && card.value === top.value + 1;
        } else if (target.type === 'tableau') {
            const destCol = this.tableau[target.col];
            const firstCard = cards[0];
            if (destCol.length === 0) {
                return firstCard.rank === 'K';
            }
            const topCard = destCol[destCol.length - 1];
            return topCard.faceUp &&
                this.isRed(topCard.suit) !== this.isRed(firstCard.suit) &&
                firstCard.value === topCard.value - 1;
        }
        return false;
    },

    executeMove(from, to, cards) {
        this.saveHistory();

        if (from.type === 'tableau') {
            const col = this.tableau[from.col];
            col.splice(col.indexOf(cards[0]), cards.length);
        } else if (from.type === 'waste') {
            this.waste.pop();
        } else if (from.type === 'foundation') {
            this.foundations[from.index].pop();
        }

        if (to.type === 'foundation') {
            this.foundations[to.index].push(cards[0]);
            this.score += 10;
            SoundManager.playPlace(); // 🔊 Success chime
        } else if (to.type === 'tableau') {
            this.tableau[to.col].push(...cards);
            if (from.type === 'waste') this.score += 5;
            if (from.type === 'foundation') this.score = Math.max(0, this.score - 10);
            SoundManager.playSlide(); // 🔊 Slide sound
        }

        if (from.type === 'tableau') {
            const col = this.tableau[from.col];
            if (col.length > 0 && !col[col.length - 1].faceUp) {
                col[col.length - 1].faceUp = true;
                this.score += 5;
                SoundManager.playFlip(); // 🔊 Flip reveal sound
            }
        }

        this.moves++;
        this.render();
        this.updateStats();
        this.checkWin();
    },

    flipCard(col) {
        const card = this.tableau[col][this.tableau[col].length - 1];
        if (!card.faceUp) {
            this.saveHistory();
            card.faceUp = true;
            SoundManager.playFlip(); // 🔊 Flip sound
            this.render();
        }
    },

    drawFromStock() {
        if (this.stock.length === 0) {
            if (this.waste.length === 0) return;
            this.currentPass++;
            this.saveHistory();
            while (this.waste.length > 0) {
                const c = this.waste.pop();
                c.faceUp = false;
                this.stock.push(c);
            }
            SoundManager.playFlip(); // 🔊 Reset deck sound
        } else {
            this.saveHistory();
            const count = Math.min(this.drawCount, this.stock.length);
            for (let i = 0; i < count; i++) {
                const c = this.stock.pop();
                c.faceUp = true;
                this.waste.push(c);
            }
            SoundManager.playFlip(); // 🔊 Draw sound
        }
        this.render();
    },

    autoMoveToFoundation(card, source) {
        for (let i = 0; i < 4; i++) {
            const f = this.foundations[i];
            if (f.length === 0 && card.rank === 'A' && this.SUITS[i] === card.suit) {
                this.executeMove(source, { type: 'foundation', index: i }, [card]);
                return;
            }
            if (f.length > 0) {
                const top = f[f.length - 1];
                if (top.suit === card.suit && card.value === top.value + 1) {
                    this.executeMove(source, { type: 'foundation', index: i }, [card]);
                    return;
                }
            }
        }
    },

    saveHistory() {
        const snap = {
            stock: this.stock.map(c => ({ ...c })),
            waste: this.waste.map(c => ({ ...c })),
            foundations: this.foundations.map(f => f.map(c => ({ ...c }))),
            tableau: this.tableau.map(t => t.map(c => ({ ...c }))),
            moves: this.moves,
            score: this.score
        };
        this.history.push(snap);
        if (this.history.length > 50) this.history.shift();
        document.getElementById('undoBtn').disabled = !['undo', 'both'].includes(this.options.strategy) || this.history.length === 0;
    },

    undo() {
        if (this.history.length === 0) return;
        const snap = this.history.pop();
        this.stock = snap.stock;
        this.waste = snap.waste;
        this.foundations = snap.foundations;
        this.tableau = snap.tableau;
        this.moves = snap.moves;
        this.score = snap.score;
        SoundManager.playSlide(); // 🔊 Undo sound
        this.render();
        this.updateStats();
    },

    showHint() {
        document.querySelectorAll('.hint-glow').forEach(el => el.classList.remove('hint-glow'));
        if (this.waste.length > 0) {
            const card = this.waste[this.waste.length - 1];
            for (let i = 0; i < 4; i++) {
                const f = this.foundations[i];
                if ((f.length === 0 && card.rank === 'A' && this.SUITS[i] === card.suit) ||
                    (f.length > 0 && f[f.length - 1].suit === card.suit && card.value === f[f.length - 1].value + 1)) {
                    const cardEl = document.querySelector(`.card[data-id="${card.id}"]`);
                    if (cardEl) { cardEl.classList.add('hint-glow'); setTimeout(() => cardEl?.classList.remove('hint-glow'), 3000); }
                    return;
                }
            }
        }
        for (let c = 0; c < 7; c++) {
            const col = this.tableau[c];
            for (let r = 0; r < col.length; r++) {
                const card = col[r];
                if (!card.faceUp) continue;
                if (r === col.length - 1) {
                    for (let i = 0; i < 4; i++) {
                        const f = this.foundations[i];
                        if ((f.length === 0 && card.rank === 'A' && this.SUITS[i] === card.suit) ||
                            (f.length > 0 && f[f.length - 1].suit === card.suit && card.value === f[f.length - 1].value + 1)) {
                            const cardEl = document.querySelector(`#tableau-${c} .card[data-id="${card.id}"]`);
                            if (cardEl) { cardEl.classList.add('hint-glow'); setTimeout(() => cardEl?.classList.remove('hint-glow'), 3000); }
                            return;
                        }
                    }
                }
                const cards = col.slice(r);
                for (let t = 0; t < 7; t++) {
                    if (t === c) continue;
                    if (this.canDrop(cards, { type: 'tableau', col: t })) {
                        const cardEl = document.querySelector(`#tableau-${c} .card[data-id="${card.id}"]`);
                        if (cardEl) { cardEl.classList.add('hint-glow'); setTimeout(() => cardEl?.classList.remove('hint-glow'), 3000); }
                        return;
                    }
                }
            }
        }
    },

    startTimer() {
        this.startTime = Date.now();
        clearInterval(this.timerInterval);
        this.timerInterval = setInterval(() => {
            const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
            const min = String(Math.floor(elapsed / 60)).padStart(2, '0');
            const sec = String(elapsed % 60).padStart(2, '0');
            document.getElementById('timer').textContent = `${min}:${sec}`;
        }, 1000);
    },

    updateStats() {
        document.getElementById('moveCount').textContent = this.moves;
        document.getElementById('scoreCount').textContent = this.score;
    },

    checkWin() {
        const totalInFoundations = this.foundations.reduce((sum, f) => sum + f.length, 0);
        if (totalInFoundations === 52) {
            clearInterval(this.timerInterval);
            SoundManager.playWin(); // 🔊 Victory fanfare!
            document.getElementById('finalMoves').textContent = this.moves;
            document.getElementById('finalScore').textContent = this.score;
            document.getElementById('finalTime').textContent = document.getElementById('timer').textContent;
            const modal = new bootstrap.Modal(document.getElementById('winModal'));
            modal.show();
        }
    },

    bindControls() {
        document.getElementById('stock').onclick = () => this.drawFromStock();
        document.getElementById('undoBtn').onclick = () => this.undo();
        document.getElementById('hintBtn').onclick = () => this.showHint();
        document.getElementById('newGameBtn').onclick = () => {
            if (confirm('Start a new game? Current progress will be lost.')) {
                this.start(this.options);
            }
        };
        document.getElementById('menuBtn').onclick = () => {
            clearInterval(this.timerInterval);
            document.getElementById('game-area').classList.add('d-none');
            document.getElementById('main-menu').classList.remove('d-none');
        };
        document.getElementById('playAgainBtn').onclick = () => {
            bootstrap.Modal.getInstance(document.getElementById('winModal')).hide();
            this.start(this.options);
        };
        document.getElementById('backToMenuBtn').onclick = () => {
            bootstrap.Modal.getInstance(document.getElementById('winModal')).hide();
            document.getElementById('game-area').classList.add('d-none');
            document.getElementById('main-menu').classList.remove('d-none');
        };
    }
};