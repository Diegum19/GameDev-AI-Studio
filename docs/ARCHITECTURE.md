# Arquitetura implementada na prévia 0.1

Electron contém uma interface sem Node no renderer. O processo principal inicia servidor HTTP **apenas em 127.0.0.1**, em porta aleatória. A sessão local utiliza segredo aleatório, transmitido pelo fragmento inicial e removido da URL pelo frontend; chamadas API levam Authorization. Host e Origin são verificados; CSP não permite scripts inline ou fontes externas.

`src/server.mjs` oferece estado, mensagens, decisões e eventos SSE. `src/orchestrator.mjs` serializa turnos por conversa, liga mensagens a uma correlação e encaminha somente o resumo escolhido pelo humano à sala coletiva. O usuário não precisa trocar a sessão da desenvolvedora de sala.

`src/codex.mjs` implementa o protocolo JSON-RPC oficial por stdio. Mantém IDs de requisições, timeouts, notificações, criação/retomada de threads, encerramento e correlação de turnos. Login fica no runtime Codex. Usa o executável instalado ou GAMEDEV_CODEX_PATH. Desativa os MCPs encontrados, pede sandbox read-only e shell_tool=false; recusa solicitações de ferramentas recebidas. Esta versão oferece conversa/planejamento; não expõe escrita Roblox.

`src/store.mjs` usa SQLite com WAL, chaves estrangeiras e BEGIN IMMEDIATE. Reservas têm agente, tarefa, prazo e geração crescente. Caminhos pai/filho são mutuamente exclusivos neste modelo inicial. Snapshots exigem reserva válida e hash-base atual. São versões **internas**, sem ligação ao Studio. IDs estáveis de objetos e mudanças de caminhos ainda precisam de implementação.

Mensagens, decisões, jobs e IDs de threads persistem. Jobs em andamento após reinício viram interrompidos, em vez de serem executados de novo automaticamente. O runtime é preguiçoso: inicia no primeiro pedido de conexão/mensagem. Nenhum polling de IA; SSE atualiza a interface e há backoff de reconexão local.

## Ainda pendente

Gateway MCP, execução/testes Roblox, diff na interface, restauração controlada, renovação/transferência de reservas, memória fornecida por recuperação contextual à IA, vários projetos na interface, autenticação de membros remotos, máquina desenvolvedora remota e modo servidor instalável. O instalador desta prévia contém um aplicativo local, não os dois modos finais.
