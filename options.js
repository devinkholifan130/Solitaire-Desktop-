/**
 * options.js - Main Menu Dropdown Handler
 * Manages game configuration selections from the main menu.
 */

const GameOptions = {
    rules: 'draw1',
    strategy: 'none',
    cardSet: 'classic',

    rulesLabels: {
        draw1: 'Classic Klondike (Draw 1)',
        draw3: 'Vegas Style (Draw 3)',
        easy: 'Easy Mode (Unlimited Passes)'
    },

    strategyLabels: {
        none: 'No Assistance',
        hints: 'Show Hints',
        undo: 'Enable Undo',
        both: 'Hints + Undo'
    },

    cardSetLabels: {
        classic: 'Classic',
        modern: 'Modern',
        neon: 'Neon',
        minimal: 'Minimalist'
    },

    init() {
        this.bindRulesDropdown();
        this.bindStrategyDropdown();
        this.bindCardSetDropdown();
        this.bindStartButton();
    },

    bindRulesDropdown() {
        const btn = document.getElementById('rulesBtn');
        const items = document.querySelectorAll('[data-rules]');
        items.forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const value = e.target.dataset.rules;
                this.rules = value;
                btn.textContent = this.rulesLabels[value];
            });
        });
    },

    bindStrategyDropdown() {
        const btn = document.getElementById('strategyBtn');
        const items = document.querySelectorAll('[data-strategy]');
        items.forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const value = e.target.dataset.strategy;
                this.strategy = value;
                btn.textContent = this.strategyLabels[value];
            });
        });
    },

    bindCardSetDropdown() {
        const btn = document.getElementById('cardSetBtn');
        const items = document.querySelectorAll('[data-cardset]');
        items.forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const value = e.target.dataset.cardset;
                this.cardSet = value;
                btn.textContent = this.cardSetLabels[value];
            });
        });
    },

    bindStartButton() {
        document.getElementById('startGameBtn').addEventListener('click', () => {
            document.getElementById('main-menu').classList.add('d-none');
            document.getElementById('game-area').classList.remove('d-none');
            SolitaireGame.start(this);
        });
    }
};

document.addEventListener('DOMContentLoaded', () => GameOptions.init());