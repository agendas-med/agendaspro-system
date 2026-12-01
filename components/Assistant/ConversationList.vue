<template>
    <div class="conv-list">
        <button type="button" class="btn btn-primary conv-new" :disabled="disabled" v-on:click="$emit('new')">
            <font-awesome icon="plus" aria-hidden="true" /> Nova conversa
        </button>

        <div class="ui-search" v-if="items.length > 5">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                stroke-linecap="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
            </svg>
            <label for="assistant-conv-search" class="sr-only">Buscar nas conversas</label>
            <input id="assistant-conv-search" type="search" v-model="query" placeholder="Buscar conversa" autocomplete="off" />
        </div>

        <UtilsLoading :loading="loading" />

        <p class="conv-state fontsize-md cinza" v-if="!loading && !items.length" role="status">
            Nenhuma conversa ainda. Escreva sua primeira pergunta para começar.
        </p>

        <p class="conv-state fontsize-md cinza" v-else-if="!loading && !shown.length" role="status">
            Nenhuma conversa encontrada.
        </p>

        <ul class="conv-items" v-if="shown.length" aria-label="Conversas com o assistente">
            <li class="conv-row m-fade-up m-stagger" v-for="(c, i) in shown" :key="c.id" :style="{ '--i': Math.min(i, 7) }">
                <button type="button" class="conv-item" :class="{ active: c.id === activeId }" :disabled="disabled"
                    :aria-current="c.id === activeId ? 'true' : 'false'" v-on:click="$emit('select', c.id)">
                    <span class="conv-top">
                        <strong class="conv-name">{{ label(c) }}</strong>
                        <span class="conv-time fontsize-sm cinza">{{ when(c) }}</span>
                    </span>
                    <span class="conv-count fontsize-sm cinza">{{ count(c) }}</span>
                </button>
                <button type="button" class="conv-delete" :class="{ 'btn-loading': c.id === deletingId }"
                    :disabled="disabled || !!deletingId" :aria-label="'Apagar conversa: ' + label(c)"
                    :title="'Apagar conversa'" v-on:click="$emit('delete', c.id)">
                    <font-awesome icon="trash-can" aria-hidden="true" />
                </button>
            </li>
        </ul>
    </div>
</template>

<script>
import { conversationLabel, formatListWhen } from '../../utils/assistant.js';

export default {
    props: {
        items: { type: Array, default: () => [] },
        activeId: { type: String, default: "" },
        loading: { type: Boolean, default: false },
        // Trocar de conversa no meio de um envio faria o histórico mudar embaixo da resposta.
        disabled: { type: Boolean, default: false },
        // Conversa sendo apagada agora (só uma por vez).
        deletingId: { type: String, default: "" }
    },
    // "delete" só pede a exclusão: a confirmação com o usuário e a chamada ao core ficam na página/controlador.
    emits: ["select", "new", "delete"],
    data() {
        return { query: "" };
    },
    computed: {
        shown() {
            const q = this.query.trim().toLowerCase();
            if (!q) return this.items;
            return this.items.filter((c) => conversationLabel(c).toLowerCase().includes(q));
        }
    },
    methods: {
        label(c) { return conversationLabel(c); },
        when(c) { return formatListWhen(c.updatedAt || c.createdAt); },
        count(c) {
            const n = c.messageCount || 0;
            return n === 1 ? "1 mensagem" : n + " mensagens";
        }
    }
}
</script>

<style scoped>
.conv-list {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    min-width: 0;
    min-height: 0;
}

.conv-new {
    width: 100%;
}

.conv-state {
    padding: var(--space-4);
    text-align: center;
}

.conv-items {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
}

.conv-row {
    position: relative;
    display: flex;
}

.conv-item {
    flex: 1;
    min-width: 0;
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    text-align: left;
    padding: var(--space-3) calc(var(--space-4) + 36px) var(--space-3) var(--space-4);
    border: 1px solid var(--cinza-medio);
    border-radius: var(--radius-md);
    background: var(--branco);
    cursor: pointer;
    transition: background-color var(--motion-fast) var(--ease-standard), border-color var(--motion-fast) var(--ease-standard);
}

.conv-item:hover:not(:disabled) {
    background: var(--cinza-claro);
}

.conv-item.active {
    border-color: var(--verde-escuro);
    background: var(--verde-claro);
}

.conv-item:disabled {
    opacity: 0.6;
    cursor: not-allowed;
}

.conv-top {
    display: flex;
    justify-content: space-between;
    gap: var(--space-3);
}

.conv-name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.conv-time {
    flex: none;
}

/* Apagar fica no canto do cartão: discreto até o foco/hover, mas sempre alcançável pelo teclado. */
.conv-delete {
    position: absolute;
    right: var(--space-2);
    bottom: var(--space-2);
    width: 32px;
    height: 32px;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--cinza);
    cursor: pointer;
    transition: background-color var(--motion-fast) var(--ease-standard), color var(--motion-fast) var(--ease-standard);
}

.conv-delete:hover:not(:disabled),
.conv-delete:focus-visible {
    background: var(--vermelho-claro-2);
    color: var(--vermelho);
}

.conv-delete:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}
</style>
