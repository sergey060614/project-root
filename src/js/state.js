"use strict";

const STORAGE_KEY = 'trello_clone_state';

export class StateManager {
    static load() {
        const data = localStorage.getItem(STORAGE_KEY);
        if (!data) return this._getDefaultState();
        try {
            return JSON.parse(data).map(col => ({
                ...col,
                cards: col.cards.map(card => ({...card}))
            }));
        } catch (e) {
            console.error('Failed to parse state from LocalStorage');
            return this._getDefaultState();
        }
    }

    static save(state) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }

    static _getDefaultState() {
        return [
            {
                id: 'col_todo_' + Date.now(),
                title: 'To Do',
                cards: [
                    { id: 'card_1', text: 'У лукоморья дуб зелёный;\nЗлатая цепь на дубе том:\nИ днём и ночью кот учёный\nВсё ходит по цепи кругом;' },
                    { id: 'card_2', text: 'Идёт направо — песнь заводит,\nНалево — сказку говорит.' }
                ]
            },
            {
                id: 'col_progress_' + Date.now(),
                title: 'In Progress',
                cards: [
                    { id: 'card_3', text: 'Белеет парус одинокой\nВ тумане моря голубом!..\nЧто ищет он в стране далекой?\nЧто кинул он в краю родном?' }
                ]
            },
            {
                id: 'col_done_' + Date.now(),
                title: 'Done',
                cards: [
                    { id: 'card_4', text: 'Мороз и солнце; день чудесный!\nЕще ты дремлешь, друг прелестный...' }
                ]
            }
        ];
    }
}

export class Actions {
    static getState() {
        return StateManager.load();
    }

    static saveStateAndRefresh(newState, refreshCallback) {
        StateManager.save(newState);
        if (refreshCallback) refreshCallback();
    }

    static findCardIndex(cardId) {
        const state = this.getState();
        for (let c = 0; c < state.length; c++) {
            const idx = state[c].cards.findIndex(card => card.id === cardId);
            if (idx !== -1) return {colIndex: c, cardIndex: idx};
        }
        return null;
    }

    static addCard(columnId, onCardCreated) {
        const state = this.getState();
        const colData = state.find(c => c.id === columnId);
        if (!colData) return;
        
        const newCardData = {
            id: 'card_' + Date.now(),
            text: 'Новая строка стихотворения...'
        };
        colData.cards.push(newCardData);
        StateManager.save(state);

        if (onCardCreated) onCardCreated(newCardData);
    }

    static deleteCard(cardId, refreshCallback) {
        const coords = this.findCardIndex(cardId);
        if (!coords) return;
        const state = this.getState();
        state[coords.colIndex].cards.splice(coords.cardIndex, 1);
        this.saveStateAndRefresh(state, refreshCallback);
    }

    static updateCardText(cardId, text) {
        const coords = this.findCardIndex(cardId);
        if (!coords) return;
        const state = this.getState();
        state[coords.colIndex].cards[coords.cardIndex].text = text;
        StateManager.save(state); 
    }

    static saveDroppedState(draggedId, targetList, placeholder, refreshCallback) {
        if (!targetList) return;
        const columnId = targetList.dataset.columnId;
        const coords = this.findCardIndex(draggedId);
        if (!coords) return;

        const state = this.getState();
        const [movedCard] = state[coords.colIndex].cards.splice(coords.cardIndex, 1);

        const targetCol = state.find(c => c.id === columnId);
        if (!targetCol) return;

        let insertIndex = 0;
        if (placeholder && placeholder.nextElementSibling && placeholder.nextElementSibling.classList.contains('card')) {
            const nextCardId = placeholder.nextElementSibling.dataset.id;
            insertIndex = targetCol.cards.findIndex(c => c.id === nextCardId);
        } else {
            insertIndex = targetCol.cards.length;
        }

        targetCol.cards.splice(insertIndex, 0, movedCard);
        this.saveStateAndRefresh(state, refreshCallback);
    }
}
