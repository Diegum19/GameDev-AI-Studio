# Auditoria inicial de reaproveitamento

Data: 07/12/2026. Foram obtidas 13 revisões do GitHub e lidos os termos de licença disponíveis, manifests e arquivos de integração selecionados. **Não** é auditoria completa de segurança nem garantia de qualidade de todos os arquivos. Somente o runtime Codex instalado e o nosso aplicativo foram executados.

## Decisão

Base principal: **Codex App Server oficial**, reutilizado como processo local já autenticado. A camada GameDev fornece equipe, conversas, memória, reservas e uma interface Electron própria. T3 Code é a melhor referência entre os cockpits completos analisados; não se justifica importar todo o seu monorepo para provar a comunicação e construir as regras específicas do Studio. A avaliação pode ser revisada se um piloto demonstrar ganho concreto.

Nenhum código do Switch, T3, Concord ou dos outros cockpits foi copiado nesta etapa. Não reaproveitamos marcas, imagens ou logos. Os clones permanecem em .research, fora do versionamento e do instalador. A compatibilidade de licenças deve ser reavaliada **por arquivo** quando houver incorporação futura.

## Comparação baseada em fontes

### sandbox-quantum/switch

- Revisão: `af891c9a6ef6e1c516ca25d6e4d147b00d47e73b`.
- Licença observada: Apache-2.0 com Commons Clause modificada.
- Evidência: [arquivo inspecionado](https://github.com/sandbox-quantum/switch/blob/af891c9a6ef6e1c516ca25d6e4d147b00d47e73b/LICENSE).
- Capacidades: Salas, humanos/agentes, conectores e documentos. Backend Python, console e gateway.
- Limitações: Cláusula restringe vender o software e derivados; limitações de sessões e MCP já relatadas pelo usuário. A revisão atual não foi executada; não afirmamos que ainda tenha todos os defeitos antigos.
- Destino: Referência comportamental; nenhum código copiado.
- Obtenção: Checkout raso concluído; fontes selecionadas inspecionadas.

### get-concord-ai/concord-mcp

- Revisão: `b23318ad48ec565d6ff7e2caccca2fcebad1a1ed`.
- Licença observada: MIT.
- Evidência: [arquivo inspecionado](https://github.com/get-concord-ai/concord-mcp/blob/b23318ad48ec565d6ff7e2caccca2fcebad1a1ed/src/tools/claim-work.ts).
- Capacidades: Tarefas, ownership, mensagens, handoff e SQLite.
- Limitações: O próprio comentário define sobreposição como aviso pontual; amplitude nunca rejeita. Esses avisos não formam um bloqueio obrigatório de escrita do Studio.
- Destino: Referência de memória e tarefas; reserva obrigatória própria.
- Obtenção: Checkout raso concluído; fontes selecionadas inspecionadas.

### pingdotgg/t3code

- Revisão: `0708252364df226b784856c8d7077458fbf0a65f`.
- Licença observada: MIT.
- Evidência: [arquivo inspecionado](https://github.com/pingdotgg/t3code/blob/0708252364df226b784856c8d7077458fbf0a65f/apps/server/src/orchestration-v2/Adapters/CodexAdapterV2.ts).
- Capacidades: Codex via effect-codex-app-server; retomada, eventos, aprovações e MCP. Electron e clientes web/mobile.
- Limitações: Candidato mais forte entre interfaces completas. Node 26.14 e pnpm 12.26 exigidos nesta revisão; adaptador acoplado a Effect, provider-core e contratos. Não é uma camada de proteção Roblox. Não compilado nesta auditoria.
- Destino: Referência de sessões/interface; sem fork integral inicial.
- Obtenção: Parcial: checkout completo encontrou caminho longo no Windows. Arquivos de licença e integração restaurados seletivamente.

### openagents-org/openagents

- Revisão: `920b570cb815b320e3fd4d5133e36696e19052c9`.
- Licença observada: Apache-2.0.
- Evidência: [arquivo inspecionado](https://github.com/openagents-org/openagents/blob/920b570cb815b320e3fd4d5133e36696e19052c9/workspace/backend/app/routers/network.py).
- Capacidades: Workspace, redes de agentes e mensagens, componentes separados de backend/frontend.
- Limitações: Estrutura orientada a redes/workspaces, requer integrar o runtime local e o gateway Roblox. Não executado; análise inicial, não auditoria de segurança completa.
- Destino: Referência futura de colaboração.
- Obtenção: Checkout raso concluído; fontes selecionadas inspecionadas.

### rainyflash/agent-room

- Revisão: `076a43aaffa97b037755032c5adff4bc6ba9cb6d`.
- Licença observada: MIT.
- Evidência: [arquivo inspecionado](https://github.com/rainyflash/agent-room/blob/076a43aaffa97b037755032c5adff4bc6ba9cb6d/package.json).
- Capacidades: Protocolo, fixtures de mensagens e federação entre dispositivos; desktop.
- Limitações: Árvore inclui criptografia Matrix/vodozemac e toolchains próprios. Aplicativo de comunicação não inclui controle transacional de escritas Roblox. Não compilado.
- Destino: Referência futura de transporte, receipts e reconexão.
- Obtenção: Checkout raso concluído; fontes selecionadas inspecionadas.

### Dimillian/CodexMonitor

- Revisão: `dd61b9abd37de5ded86e82b9fe8a83fd49d46fa5`.
- Licença observada: MIT.
- Evidência: [arquivo inspecionado](https://github.com/Dimillian/CodexMonitor/blob/dd61b9abd37de5ded86e82b9fe8a83fd49d46fa5/src-tauri/src/backend/app_server.rs).
- Capacidades: JSON-RPC, threads e subprocesso Codex; desktop Tauri/React.
- Limitações: README documenta Windows opt-in com Rust, CMake e LLVM/Clang. Build adicionaria toolchains ausentes. Não compilado.
- Destino: Referência de lifecycle, eventos e correlação.
- Obtenção: Checkout raso concluído; fontes selecionadas inspecionadas.

### zetbrush/multiagents

- Revisão: `b0ed6961e445e7bfc570456737954344ec52e20e`.
- Licença observada: MIT declarada no package.json; LICENSE ausente na raiz inspecionada.
- Evidência: [arquivo inspecionado](https://github.com/zetbrush/multiagents/blob/b0ed6961e445e7bfc570456737954344ec52e20e/package.json).
- Capacidades: Broker SQLite/HTTP e orquestrador, drivers Codex, mensageria e revisão.
- Limitações: Depende de Bun; declaração de licença sem arquivo de termos na revisão inspecionada exige esclarecer antes de copiar. Não executado.
- Destino: Sem incorporação de código.
- Obtenção: Checkout raso concluído; fontes selecionadas inspecionadas.

### prakrititz/relayBrain

- Revisão: `64f04124a7242c9a92e38703b95b9d55f0d056b0`.
- Licença observada: MIT.
- Evidência: [arquivo inspecionado](https://github.com/prakrititz/relayBrain/blob/64f04124a7242c9a92e38703b95b9d55f0d056b0/backend/coordinator/lockTable.js).
- Capacidades: Tabela de locks, TTL, identidade de workspace e sessão, painel de grafo.
- Limitações: Chaves e identidade focadas em arquivos e workspace local; não provam exclusão distribuída entre instâncias Studio. Não executado.
- Destino: Referência de TTL/identidade; não usar como garantia Studio.
- Obtenção: Checkout raso concluído; fontes selecionadas inspecionadas.

### theflock-labs/flock-code

- Revisão: `16b15cc5d0407a09ea300f574e1b91d0ccf2d02a`.
- Licença observada: Apache-2.0.
- Evidência: [arquivo inspecionado](https://github.com/theflock-labs/flock-code/blob/16b15cc5d0407a09ea300f574e1b91d0ccf2d02a/README.md).
- Capacidades: Cockpit multiagente, SQLite e knowledge graph.
- Limitações: A revisão anuncia macOS Apple Silicon e login flock/Google. Portar a base inteira para Windows não atende o caminho mais curto. Não compilado.
- Destino: Referência visual/conceitual.
- Obtenção: Checkout raso concluído; fontes selecionadas inspecionadas.

### vincentkoc/multicodex

- Revisão: `eb4dbb2bf2be23370f627304d0307cb434b843ca`.
- Licença observada: Não estabelecida: sem LICENSE na raiz e sem campo license no package.json inspecionado.
- Evidência: [arquivo inspecionado](https://github.com/vincentkoc/multicodex/blob/eb4dbb2bf2be23370f627304d0307cb434b843ca/package.json).
- Capacidades: Sala multiplayer para Codex local, ACP, terminal e node-pty.
- Limitações: Integração ACP/terminal adiciona outra camada; falta autorização clara de reutilização na revisão inspecionada. Não executado.
- Destino: Sem incorporação de código.
- Obtenção: Checkout raso concluído; fontes selecionadas inspecionadas.

### LevDomasnih/coordinaut

- Revisão: `2820e833970c7171e2d5279cd84edfefe1f73b91`.
- Licença observada: MIT.
- Evidência: [arquivo inspecionado](https://github.com/LevDomasnih/coordinaut/blob/2820e833970c7171e2d5279cd84edfefe1f73b91/packages/core/src/index.ts).
- Capacidades: Tarefas, globs, leases, mensagens/receipts e agentInstanceId/threadId.
- Limitações: Escopos são globs de arquivos de repositório; adaptação para identidades de instâncias Roblox continua necessária. Não executado.
- Destino: Boa referência futura de handoff e leases.
- Obtenção: Checkout raso concluído; fontes selecionadas inspecionadas.

### open-mercato/cezar

- Revisão: `381460b35788e930ce3d729f597763593063e0d2`.
- Licença observada: MIT.
- Evidência: [arquivo inspecionado](https://github.com/open-mercato/cezar/blob/381460b35788e930ce3d729f597763593063e0d2/packages/cezar/package.json).
- Capacidades: Cockpit de tarefas com CLIs existentes, API e interface, releases Windows.
- Limitações: Descrição do pacote ainda destaca claude/gh; README amplia provedores. Workflows centrados em repositórios e tarefas; falta proteção de Studio. Não compilado.
- Destino: Alternativa de cockpit; não escolhida para o núcleo.
- Obtenção: Checkout raso concluído; fontes selecionadas inspecionadas.

### openai/codex

- Revisão: `42252e2da9d7184eac130c6e60f4f46a06be343e`.
- Licença observada: Apache-2.0.
- Evidência: [arquivo inspecionado](https://github.com/openai/codex/blob/42252e2da9d7184eac130c6e60f4f46a06be343e/codex-rs/app-server/README.md).
- Capacidades: Motor oficial já instalado: autenticação ChatGPT, threads, turnos, notificações e aprovações.
- Limitações: Requer implementar colaboração específica. O checkout da revisão remota não foi recompilado; a prova executa o binário instalado 0.172.0.
- Destino: Base principal: runtime oficial por protocolo, com camada própria pequena.
- Obtenção: Parcial: checkout completo encontrou caminho longo no Windows. Arquivos de licença e integração restaurados seletivamente.

## Critérios de escolha

1. Login ChatGPT e múltiplas sessões reais preservando contexto.
2. Windows e esforço para entregar um instalador.
3. Capacidade de interpor controles obrigatórios de ferramentas.
4. Memória, identificação de origem e persistência independentes do chat.
5. Dependências e manutenção que a equipe terá de assumir.
6. Termos de reutilização documentados.

## Riscos que nenhuma base resolveu por nós

- Uma reserva em banco não é uma transação com o Studio ou Team Create.
- Código Luau arbitrário pode escapar do escopo pretendido de um recurso.
- Alterações manuais e atrasos de replicação precisam de reconciliação.
- Cada computador deverá ter seu próprio runtime e autenticação; esta versão é local.

## Fontes oficiais complementares

- [Protocolo Codex App Server](https://learn.chatgpt.com/docs/app-server). O schema efetivamente usado foi gerado pelo executável 0.172.0 instalado, evitando assumir equivalência com o main remoto.
- [MCP do Roblox](https://create.roblox.com/docs/studio/mcp). Documentação consultada; nenhum Studio estava conectado durante a inspeção.
- Prova real registrada em docs/VALIDATION.md.
