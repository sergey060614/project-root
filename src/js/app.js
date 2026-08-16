import '../css/styles.css';
import { StateManager, Actions } from './state.js';

// --- Рендеринг DOM ---
class Renderer {
    static renderBoard() {
        const boardEl = document.getElementById('board');
        if (!boardEl) return;
        
        const state = StateManager.load();
        boardEl.innerHTML = '';
        
        state.forEach(columnData => {
            const columnEl = this.createColumn(columnData);
            boardEl.appendChild(columnEl);
        });
    }

    static createColumn({id, title, cards}) {
        const col = document.createElement('div');
        col.className = 'column';
        col.dataset.id = id;

        const header = document.createElement('div');
        header.className = 'column-header';
        header.textContent = title;
        col.appendChild(header);

        const list = document.createElement('div');
        list.className = 'cards-list';
        list.dataset.columnId = id;
        
        cards.forEach(card => {
            list.appendChild(this.createCard(card));
        });
        
        col.appendChild(list);
        
        const addBtn = document.createElement('button');
        addBtn.className = 'add-card-btn';
        addBtn.textContent = 'Add another card';
        
        addBtn.addEventListener('click', (e) => {
            e.preventDefault();
            Actions.addCard(id, (newCardData) => {
                const newCardEl = Renderer.createCard(newCardData);
                list.appendChild(newCardEl);
                const editable = newCardEl.querySelector('.card-content');
                if (editable) {
                    setTimeout(() => {
                        editable.focus();
                        document.execCommand('selectAll', false, null);
                    }, 50);
                }
            });
        });
        col.appendChild(addBtn);

        return col;
    }

    static createCard({id, text}) {
        const card = document.createElement('div');
        card.className = 'card';
        card.dataset.id = id;

        const content = document.createElement('div');
        content.className = 'card-content';
        content.contentEditable = 'true';
        content.textContent = text;
        
        content.addEventListener('blur', () => Actions.updateCardText(id, content.textContent.trim()));
        content.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) { 
                e.preventDefault();
                content.blur();
            }
        });

        const delBtn = document.createElement('button');
        delBtn.className = 'delete-btn';
        delBtn.title = 'Delete card';
        delBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            e.preventDefault();
            Actions.deleteCard(id, () => Renderer.renderBoard());
        });

        card.appendChild(content);
        card.appendChild(delBtn);

        card.addEventListener('mousedown', (e) => {
            if (e.target === delBtn || e.target === content || e.target.closest('.delete-btn')) {
                return;
            }
            Handlers.onMouseDown(e, card);
        });
        
        return card;
    }
}

const Handlers = {
    draggedEl: null,
    ghostEl: null,
    placeholder: null,
    shiftX: 0,
    shiftY: 0,
    currentTargetList: null,

    onMouseDown(e, cardEl) {
        if (e.button !== 0) return;
        e.preventDefault();

        this.draggedEl = cardEl;
        const rect = cardEl.getBoundingClientRect();
        
        this.shiftX = e.clientX - rect.left;
        this.shiftY = e.clientY - rect.top;

        this.placeholder = document.createElement('div');
        this.placeholder.className = 'placeholder';
        this.placeholder.style.height = rect.height + 'px';

        cardEl.parentNode.insertBefore(this.placeholder, cardEl);
        this.currentTargetList = cardEl.parentNode;
        
        cardEl.classList.add('dragging');

        this.ghostEl = cardEl.cloneNode(true);
        this.ghostEl.classList.remove('dragging');
        this.ghostEl.classList.add('ghost');
        this.ghostEl.style.width = rect.width + 'px';
        this.ghostEl.style.height = rect.height + 'px';
        this.ghostEl.style.position = 'fixed';
        this.ghostEl.style.zIndex = '1000';
        document.body.appendChild(this.ghostEl);
        
        this.moveAt(e.clientX, e.clientY);

        document.addEventListener('mousemove', this.onMouseMove);
        document.addEventListener('mouseup', this.onMouseUp);
    },

    moveAt(clientX, clientY) {
        if (!this.ghostEl) return;
        this.ghostEl.style.left = clientX - this.shiftX + 'px';
        this.ghostEl.style.top = clientY - this.shiftY + 'px';
    },

    onMouseMove: (e) => {
        const self = Handlers;
        if (!self.ghostEl) return;

        self.moveAt(e.clientX, e.clientY);

        self.ghostEl.style.display = 'none';
        const elemBelow = document.elementFromPoint(e.clientX, e.clientY);
        self.ghostEl.style.display = 'block';

        if (!elemBelow) return;

        const listBelow = elemBelow.closest('.cards-list');
        const cardBelow = elemBelow.closest('.card:not(.ghost):not(.dragging)');

        if (listBelow) {
            self.currentTargetList = listBelow;

            if (cardBelow) {
                const rect = cardBelow.getBoundingClientRect();
                const isBefore = (e.clientY - rect.top) < (rect.height / 2);

                if (isBefore) {
                    listBelow.insertBefore(self.placeholder, cardBelow);
                } else {
                    listBelow.insertBefore(self.placeholder, cardBelow.nextSibling);
                }
            } else {
                const hasVisibleCards = Array.from(listBelow.children)
                    .some(el => el.classList.contains('card') && !el.classList.contains('dragging'));
                if (!hasVisibleCards) {
                    listBelow.appendChild(self.placeholder);
                }
            }
        }
    },

    onMouseUp: () => {
        const self = Handlers;
        document.removeEventListener('mousemove', self.onMouseMove);
        document.removeEventListener('mouseup', self.onMouseUp);

        if (self.ghostEl) {
            self.ghostEl.remove();
            self.ghostEl = null;
        }

        if (self.draggedEl) {
            const cardId = self.draggedEl.dataset.id;
            self.draggedEl.classList.remove('dragging');
            Actions.saveDroppedState(cardId, self.currentTargetList, self.placeholder, () => Renderer.renderBoard());
        }

        if (self.placeholder && self.placeholder.parentNode) {
            self.placeholder.remove();
        }

        self.draggedEl = null;
        self.placeholder = null;
        self.currentTargetList = null;
    }
};

document.addEventListener('DOMContentLoaded', () => {
    Renderer.renderBoard();
});
