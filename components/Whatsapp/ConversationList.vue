<template>
    <div class="conv-list">
        <div class="conv-head">
            <div class="ui-search">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                    stroke-linecap="round" aria-hidden="true">
                    <circle cx="11" cy="11" r="7" />
                    <path d="m20 20-3.5-3.5" />
                </svg>
                <label for="wa-conv-search" class="sr-only">Buscar nas conversas carregadas</label>
                <input id="wa-conv-search" type="search" v-model="query" placeholder="Buscar por nome, telefone ou mensagem"
                    autocomplete="off" />
            </div>

            <div class="ui-chips" role="group" aria-label="Filtrar conversas">
                <button v-for="f in filters" :key="f.value" type="button" class="ui-chip"
                    :aria-pressed="f.value === filter ? 'true' : 'false'" v-on:click="$emit('filter', f.value)">
                    {{ f.short }}
                    <span v-if="countOf(f.value) !== null" class="ui-chip-count"
                        :class="{ 'is-alert': f.value === 'waiting' && countOf(f.value) > 0 }">{{ countOf(f.value) }}</span>
                </button>
            </div>
        </div>

        <UtilsLoading :loading="loading" />

        <div v-if="error && !loading" class="conv-state" role="alert">
            <p>{{ error }}</p>
            <button type="button" class="btn btn-primary" v-on:click="$emit('retry')">Tentar novamente</button>
        </div>

        <p class="conv-state fontsize-md cinza" v-else-if="!loading && !items.length" role="status">
            {{ emptyText }}
        </p>

        <p class="conv-state fontsize-md cinza" v-else-if="!loading && !shown.length" role="status">
            Nenhuma conversa carregada corresponde à busca.
        </p>

        <ul class="conv-items" v-if="!loading && !error && shown.length" aria-label="Conversas do WhatsApp">
            <li v-for="(c, convIndex) in shown" :key="c.id" class="m-fade-up m-stagger" :style="{ '--i': Math.min(convIndex, 7) }">
                <button type="button" class="conv-item" :class="{ active: c.id === selectedId }"
                    :aria-current="c.id === selectedId ? 'true' : 'false'" v-on:click="$emit('select', c.id)">
                    <span class="ui-initials" :class="tone(c)" aria-hidden="true">{{ initials(c.name) }}</span>
                    <span class="conv-body">
                        <span class="conv-top">
                            <strong class="conv-name">{{ c.name }}</strong>
                            <span class="conv-time fontsize-sm cinza">{{ listTime(c) }}</span>
                        </span>
                        <span class="conv-preview fontsize-sm cinza">{{ preview(c) }}</span>
                        <span class="ui-status fontsize-sm" :class="tag(c).tone ? 'tone-' + tag(c).tone : ''">{{ tag(c).label }}</span>
                    </span>
                </button>
            </li>
        </ul>

        <button type="button" class="btn btn-cinza conv-more" v-if="!loading && !error && hasMore"
            :class="{ 'btn-loading': loadingMore }" :disabled="loadingMore" v-on:click="$emit('more')">
            Carregar mais conversas
        </button>
    </div>
</template>

<script>
import { CONVERSATION_FILTERS, categoryTag, conversationCategory, formatListTime } from '../../utils/whatsapp.js';
import { initialsOf, toneOfCategory } from '../../utils/initials.js';

// Nomes curtos para os chips (o texto longo continua nos filtros do utilitário, que o servidor/testes usam).
const SHORT_LABELS = { all: "Todas", waiting: "Aguardando", mine: "Minhas", assumed: "Assumidas", bot: "Bot", optout: "Opt-out" };
// Chave do resumo (selo do menu) que corresponde a cada filtro; "all" usa o total.
const SUMMARY_KEYS = { all: "total", waiting: "waiting", mine: "mine", assumed: "assumed", bot: "bot", optout: "optedOut" };

export default {
    props: {
        items: { type: Array, default: () => [] },
        filter: { type: String, default: "all" },
        selectedId: { type: Number, default: null },
        loading: { type: Boolean, default: false },
        loadingMore: { type: Boolean, default: false },
        hasMore: { type: Boolean, default: false },
        error: { type: String, default: "" }
    },
    emits: ["select", "filter", "more", "retry"],
    data() {
        return {
            query: "",
            filters: CONVERSATION_FILTERS.map((f) => ({ ...f, short: SHORT_LABELS[f.value] || f.label }))
        };
    },
    computed: {
        emptyText() {
            return this.filter === "all"
                ? "Nenhuma conversa ainda. Quando um cliente escrever para o número da plataforma, ela aparece aqui."
                : "Nenhuma conversa neste filtro.";
        },
        // Busca só nas conversas já carregadas (o servidor não filtra por texto).
        shown() {
            const q = this.query.trim().toLowerCase();
            if (!q) return this.items;
            const digits = q.replace(/\D/g, "");
            return this.items.filter((c) => {
                const text = `${c.name || ""} ${(c.lastMessage && c.lastMessage.body) || ""}`.toLowerCase();
                if (text.includes(q)) return true;
                return digits.length >= 3 && String(c.waId || c.phone || "").replace(/\D/g, "").includes(digits);
            });
        },
        summary() {
            const badge = this.$whatsappBadge;
            return badge && badge.state ? badge.state.summary : null;
        }
    },
    methods: {
        // Contagem do resumo da empresa; sem resumo (ainda carregando ou WhatsApp desligado) o chip fica sem número.
        countOf(value) {
            const s = this.summary;
            if (!s) return null;
            const n = s[SUMMARY_KEYS[value]];
            return typeof n === "number" ? n : null;
        },
        tag(c) {
            return categoryTag(c.category);
        },
        tone(c) {
            return toneOfCategory(c.category || conversationCategory(c));
        },
        initials(name) {
            return initialsOf(name);
        },
        listTime(c) {
            return formatListTime(c.lastMessageAt);
        },
        preview(c) {
            const m = c.lastMessage;
            if (!m || !m.body) return "Sem mensagens";
            const prefix = m.direction !== "out" ? "" : m.author === "bot" ? "Bot: " : "Atendente: ";
            return prefix + m.body;
        }
    }
}
</script>

<style scoped>
.conv-list {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    min-width: 0;
    min-height: 0;
}

.conv-head {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
}

.conv-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: var(--space-4);
    padding: var(--space-4);
}

.conv-state .btn {
    width: auto;
}

.conv-items {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
}

.conv-item {
    display: flex;
    align-items: flex-start;
    gap: var(--space-3);
    width: 100%;
    text-align: left;
    padding: var(--space-3) var(--space-4);
    border: 1px solid var(--cinza-medio);
    border-radius: var(--radius-md);
    background: var(--branco);
    cursor: pointer;
    transition: background-color var(--motion-fast) var(--ease-standard), border-color var(--motion-fast) var(--ease-standard), box-shadow var(--motion-base) var(--ease-standard);
}

.conv-item:hover {
    background: var(--cinza-claro);
}

.conv-item.active {
    border-color: var(--verde-escuro);
    background: var(--verde-claro);
    box-shadow: var(--boxshadow-default);
}

.conv-body {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    min-width: 0;
    flex: 1;
}

.conv-top {
    display: flex;
    justify-content: space-between;
    gap: var(--space-3);
}

.conv-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.conv-time {
    flex: none;
}

.conv-preview {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    overflow-wrap: anywhere;
}

.conv-more {
    width: 100%;
    max-width: none;
}
</style>
