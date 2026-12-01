<template>
    <div class="af" ref="root" v-if="visible" v-show="!suspended">
        <Transition name="dropdown">
            <section v-if="open" id="assistant-float-panel" class="af-panel" ref="panel" role="dialog" aria-modal="false"
                aria-label="Assistente" tabindex="-1">
                <header class="af-head">
                    <button type="button" class="af-icon" v-if="view === 'chat'" aria-label="Voltar para as conversas"
                        v-on:click="goHome()">
                        <font-awesome icon="angle-left" aria-hidden="true" />
                    </button>
                    <span class="af-avatar" aria-hidden="true" v-else>IA</span>
                    <strong class="af-title fontsize-md-bold">{{ view === 'chat' ? chatTitle : 'Assistente' }}</strong>
                    <NuxtLink to="/assistente/conversa" class="af-full fontsize-sm" v-on:click="close(false)">Tela cheia</NuxtLink>
                    <button type="button" class="af-icon" aria-label="Fechar assistente" v-on:click="close(true)">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                            stroke-linecap="round" aria-hidden="true">
                            <path d="M6 6l12 12M18 6 6 18" />
                        </svg>
                    </button>
                </header>

                <div class="af-body" v-if="view === 'home'">
                    <button type="button" class="btn btn-primary af-new" :disabled="busy" v-on:click="startNew()">
                        <font-awesome icon="plus" aria-hidden="true" /> Perguntar ou pedir uma ação
                    </button>

                    <p class="af-label fontsize-sm cinza" id="af-recent-label">Conversas recentes</p>
                    <p class="fontsize-sm cinza af-empty" v-if="!recent.length" role="status">
                        Nenhuma conversa ainda. Faça sua primeira pergunta.
                    </p>
                    <ul class="af-list" v-else aria-labelledby="af-recent-label">
                        <li v-for="c in recent" :key="c.id">
                            <button type="button" class="af-item" :disabled="busy" v-on:click="openConversation(c.id)">
                                <span class="af-item-top">
                                    <strong class="af-item-name">{{ label(c) }}</strong>
                                    <span class="fontsize-sm cinza af-item-time">{{ when(c) }}</span>
                                </span>
                                <span class="fontsize-sm cinza">{{ count(c) }}</span>
                            </button>
                        </li>
                    </ul>
                    <p class="fontsize-sm cinza af-note">
                        Ações que alteram dados só são executadas depois que você confirma.
                    </p>
                </div>

                <div class="af-chat" v-else>
                    <AssistantChatPanel compact />
                </div>
            </section>
        </Transition>

        <button type="button" class="af-fab m-press" ref="fab" aria-controls="assistant-float-panel"
            :aria-expanded="open ? 'true' : 'false'" :aria-label="open ? 'Fechar assistente' : 'Abrir assistente'"
            v-on:click="toggle()">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
                stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" v-if="!open">
                <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1 1 21 12Z" />
                <path d="M9 11h.01M12.5 11h.01M16 11h.01" />
            </svg>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                stroke-linecap="round" aria-hidden="true" v-else>
                <path d="M6 6l12 12M18 6 6 18" />
            </svg>
            <span class="af-dot" v-if="pending" aria-hidden="true"></span>
        </button>
    </div>
</template>

<script>
import { conversationLabel, formatListWhen } from '../../utils/assistant.js';
import { shouldShowFloating, recentConversations } from '../../utils/assistantFloating.js';

// Botão flutuante + painel ancorado (não modal: a página continua visível e utilizável por trás).
// Reaproveita o controlador compartilhado ($assistant) e o AssistantChatPanel em versão compacta.
export default {
    props: {
        // Escondido temporariamente (menu lateral aberto no celular).
        suspended: { type: Boolean, default: false }
    },
    data() {
        return { open: false, view: "home" };
    },
    computed: {
        state() { return this.$assistant.state; },
        visible() {
            return shouldShowFloating({ path: this.$route.path, status: this.state.status });
        },
        busy() { return this.state.sending || this.state.recovering; },
        recent() { return recentConversations(this.state.conversations, 4); },
        // Ponto de atenção: há uma proposta de ação esperando confirmação na conversa aberta.
        pending() {
            return this.state.actions.some((a) => a.state === "pending");
        },
        chatTitle() {
            const active = this.state.conversations.find((c) => c.id === this.state.activeId);
            return active ? conversationLabel(active) : "Nova conversa";
        }
    },
    watch: {
        // Trocar de tela fecha o painel (não deixa um painel solto sobre outra página).
        "$route.path"() { if (this.open) this.close(false); },
        visible(v) { if (!v && this.open) this.close(false); }
    },
    mounted() {
        this.onPointerDown = (event) => {
            if (!this.open) return;
            const root = this.$refs.root;
            if (root && !root.contains(event.target)) this.close(false);
        };
        this.onKeydown = (event) => {
            if (!this.open || event.key !== "Escape" || event.defaultPrevented) return;
            this.close(true);
        };
        document.addEventListener("pointerdown", this.onPointerDown);
        document.addEventListener("keydown", this.onKeydown);
    },
    beforeUnmount() {
        document.removeEventListener("pointerdown", this.onPointerDown);
        document.removeEventListener("keydown", this.onKeydown);
    },
    methods: {
        label(c) { return conversationLabel(c); },
        when(c) { return formatListWhen(c.updatedAt || c.createdAt); },
        count(c) {
            const n = c.messageCount || 0;
            return n === 1 ? "1 mensagem" : n + " mensagens";
        },
        toggle() {
            if (this.open) this.close(true);
            else this.openPanel();
        },
        openPanel() {
            // Já há uma conversa aberta (ou envio em curso): volta direto para ela.
            this.view = this.state.activeId || this.state.messages.length || this.busy ? "chat" : "home";
            this.open = true;
            if (!this.state.conversations.length) this.$assistant.refreshConversations();
            this.$nextTick(() => this.focusInside());
        },
        // returnFocus: devolve o foco ao botão (Esc, botão fechar); clique fora não "rouba" o foco do que o usuário clicou.
        close(returnFocus) {
            this.open = false;
            if (returnFocus) this.$nextTick(() => { if (this.$refs.fab) this.$refs.fab.focus(); });
        },
        goHome() {
            this.view = "home";
            this.$nextTick(() => this.focusInside());
        },
        async openConversation(id) {
            this.view = "chat";
            if (id !== this.state.activeId) await this.$assistant.openConversation(id);
            this.$nextTick(() => this.focusInside("textarea"));
        },
        startNew() {
            this.$assistant.startNew();
            this.view = "chat";
            this.$nextTick(() => this.focusInside("textarea"));
        },
        focusInside(selector) {
            const panel = this.$refs.panel;
            if (!panel) return;
            const target = (selector && panel.querySelector(selector)) || panel.querySelector(".af-new, .af-item, textarea") || panel;
            target.focus({ preventScroll: true });
        }
    }
}
</script>

<style scoped>
.af {
    position: fixed;
    right: var(--space-6);
    bottom: var(--space-6);
    z-index: 25;
}

.af-fab {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 56px;
    height: 56px;
    border: 0;
    border-radius: var(--radius-full);
    background: var(--verde-escuro-2);
    color: #fff;
    box-shadow: var(--boxshadow-regular);
    cursor: pointer;
}

.af-fab:focus-visible,
.af-icon:focus-visible,
.af-item:focus-visible {
    outline: 2px solid var(--verde-escuro-2);
    outline-offset: 2px;
}

.af-dot {
    position: absolute;
    top: 6px;
    right: 6px;
    width: 12px;
    height: 12px;
    border-radius: var(--radius-full);
    background: #f5b301;
    border: 2px solid #fff;
}

.af-panel {
    position: absolute;
    right: 0;
    bottom: calc(100% + var(--space-3));
    display: flex;
    flex-direction: column;
    width: 400px;
    height: min(580px, calc(100vh - 150px));
    background: var(--branco);
    border: 1px solid var(--cinza-medio);
    border-radius: var(--radius-lg);
    box-shadow: var(--boxshadow-bold);
    overflow: hidden;
    transform-origin: bottom right;
}

.af-panel:focus {
    outline: none;
}

.af-head {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-4);
    border-bottom: 1px solid var(--cinza-medio);
    background: var(--cinza-claro);
}

.af-avatar {
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border-radius: var(--radius-full);
    background: var(--verde-escuro-2);
    color: #fff;
    font-size: 12px;
    font-weight: 700;
}

.af-title {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.af-full {
    flex: none;
    color: var(--verde-escuro-2);
    text-decoration: underline;
}

.af-icon {
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--cinza);
    cursor: pointer;
    transition: background-color var(--motion-fast) var(--ease-standard);
}

.af-icon:hover {
    background: var(--cinza-medio);
}

.af-body {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    padding: var(--space-4);
    overflow-y: auto;
    min-height: 0;
    flex: 1;
}

.af-new {
    width: 100%;
    max-width: none;
}

.af-label {
    margin-top: var(--space-2);
}

.af-empty {
    padding: var(--space-4) 0;
}

.af-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
}

.af-item {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    width: 100%;
    text-align: left;
    padding: var(--space-3) var(--space-4);
    border: 1px solid var(--cinza-medio);
    border-radius: var(--radius-md);
    background: #fff;
    cursor: pointer;
    transition: background-color var(--motion-fast) var(--ease-standard), border-color var(--motion-fast) var(--ease-standard);
}

.af-item:hover:not(:disabled) {
    background: var(--verde-claro);
    border-color: var(--verde-escuro);
}

.af-item:disabled {
    opacity: 0.6;
    cursor: not-allowed;
}

.af-item-top {
    display: flex;
    justify-content: space-between;
    gap: var(--space-3);
}

.af-item-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.af-item-time {
    flex: none;
}

.af-note {
    margin-top: auto;
    padding-top: var(--space-2);
}

.af-chat {
    flex: 1;
    min-height: 0;
}

@media (max-width: 600px) {
    .af {
        right: var(--space-4);
        bottom: var(--space-4);
    }

    /* Celular: o painel ocupa a largura da tela (menos as margens), ancorado acima do botão. */
    .af-panel {
        position: fixed;
        left: var(--space-3);
        right: var(--space-3);
        bottom: calc(var(--space-4) + 56px + var(--space-3));
        width: auto;
        height: min(560px, calc(100vh - 170px));
    }
}
</style>
