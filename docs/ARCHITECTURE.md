# Arquitetura atual — prévia 0.4

Electron oferece interface sem Node no renderer, com sandbox, contextIsolation e trava de instância única. Um servidor HTTP escuta apenas em 127.0.0.1, em porta aleatória. A API humana usa um segredo distinto das capacidades dos agentes; Host, Origin, limites de texto e CSP são verificados.

## Equipe entre computadores

TeamController seleciona modo local, central ou integrante e persiste a conexão no userData. Uma central HTTP separada escuta somente em 127.0.0.1:18790; apenas esse serviço pode ser encaminhado por HTTPS privado. A interface humana e os gateways MCP continuam locais. TeamClient rejeita HTTP fora de loopback, credenciais em URL, caminhos, redirects e certificados inválidos.

A central guarda membros, hashes de credenciais com escopos humano/executor, convites de dez minutos consumidos atomicamente, tarefas, consultas, mensagens, eventos, decisões e sessões SQLite. Há no máximo três integrantes ativos. Revogação invalida tarefas e pedidos que já estavam em espera. Tokens de integrante não são administrativos.

Cada executor tem boot aleatório e geração. A mesma execução retoma comunicação sem duplicar o modelo; novo boot invalida a anterior após desconexão/expiração de presença. Reinício da central interrompe tarefas em execução e preserva a fila. Tarefas de IA interrompidas não são repetidas automaticamente. Só a confirmação convencional do resultado tem até três tentativas; o resultado também fica salvo localmente.

Cada desenvolvedora tem conversa principal e sessão de apoio independente, para ajudar enquanto está ocupada. O apoio recebe só o pedido técnico compartilhado e a orientação da coordenadora, sem histórico privado; dispõe apenas de catálogo/leitura do Studio compartilhado. São quatro papéis lógicos, com sessões auxiliares. A coordenadora serializa turnos com contextos coletivo e privados separados.

team_ask_peer exige consulta concluída, escolhe colega online e espera sua resposta pela central. A colega também consulta a coordenadora antes de ajudar. Limites: quatro consultas e dois pedidos de ajuda por tarefa principal; uma consulta e nenhum repasse na sessão de apoio. A sala coletiva registra as trocas; a conclusão principal vai ao chat privado de origem. Long polling avisa executores/interfaces sem consumir modelos ociosos.

O MCP da desenvolvedora reúne team_consult, team_ask_peer, team_status, studio_catalog, studio_read e studio_propose. Coordenadora e apoio têm credenciais/inventários próprios com só catálogo/leitura. startGuardMcp valida origem, autenticação, inventário e argumentos; os MCPs ficam em portas locais não encaminhadas. O gateway antigo continua bloqueado no modo equipe.

TeamStudio compartilha somente um Studio da central, por seleção humana. shareId aleatório e nonce da seleção invalidam propostas/leituras antigas, inclusive ao selecionar novamente o mesmo lugar. studio_reads registra membro, tarefa, boot, geração, sessão, script e hash. Propor exige consulta concluída e leitura desta versão pela própria desenvolvedora na tarefa atual. Apoio não propõe.

Propostas usam o journal local existente, com autoria e correlação de equipe. Só o humano da central aplica. A aplicação revalida autora/tarefa/sessão antes e após a leitura e usa reserva/CAS 0.2. O fechamento aguarda aplicações pendentes antes de fechar o banco. Histórico local anterior não é compartilhado.

Não distribuímos GetDebugId como identidade entre Studios. Outros PCs acessam a referência central por RPC autenticado, sem escrever no Studio próprio. Identidade/replicação Team Create seguem pendentes. [Decisão](DECISIONS/002-team-studio-reference.md), [provas Roblox](TEAM_ROBLOX.md) e [rede](TEAM_NETWORK.md).

## Coordenação automática

Cada tarefa da desenvolvedora passa obrigatoriamente por três etapas: a própria desenvolvedora formula uma consulta técnica; a coordenadora responde na sala coletiva; a desenvolvedora recebe a orientação no mesmo thread e continua no chat particular. O humano não marca opção nem escreve resumo. Campos antigos consult/sharedBrief não controlam mais o fluxo.

team_consult permite aprofundar a discussão durante a tarefa, com limite de quatro consultas por tarefa para evitar ciclos. A correlação fica em consultations. Propostas do agente são recusadas sem consulta concluída ou se a tarefa mudar durante a leitura. Falha da coordenadora impede avanço silencioso.

Há chats privados separados com desenvolvedora e coordenadora, além da sala coletiva. Cada conversa tem um thread persistente. A conversa privada com a coordenadora não é publicada automaticamente. O resumo compartilhado é produzido pela IA; não copiamos todo o histórico privado, mas não há garantia determinística de que o modelo sempre omitirá qualquer dado pessoal da tarefa.

## Gateway Roblox

O transporte MCP oficial fica no backend. O agente desenvolvedor vê somente team_consult, studio_catalog, studio_read e studio_propose. A coordenadora vê catálogo e leitura. O agente não pode selecionar Studio, habilitar escrita, aplicar, executar Luau arbitrário, inserir objetos ou usar Open Cloud. O runtime inicia com os MCPs originais e apps desativados, shell desabilitado e inventário verificado. Apenas as ferramentas limitadas do gateway têm aprovação automática.

UniqueId não pôde ser lido no Luau do MCP. A identidade usa GetDebugId(0) do DataModel e script junto do ID do Studio, limitada à sessão. Não é uma identidade persistente ou equivalente entre PCs. A proposta inclui um nonce do processo; após reiniciar é necessário reler e criar proposta nova.

Leitura usa GetEditorSource. O aplicativo calcula SHA-256 e a escrita usa um template interno com UpdateSourceAsync, comparando a fonte completa dentro de cada tentativa do callback. ID, prazo, modo Edit e lugar não publicado também são verificados. Código proposto é dado codificado em literais de bytes, nunca instrução executada pelo gateway.

## Journal e versões

Antes da rede, o gateway confere a fonte, reserva o recurso e grava applying com fontes anterior/posterior duráveis em transação SQLite. Depois relê o resultado, guarda versões e registra commit. Timeout, crash ou fonte divergente mantêm bloqueio applying/uncertain, mesmo após expirar a reserva. Inspeção não libera automaticamente: ler a fonte não prova que o comando remoto terminou.

Escrita validada somente em ModuleScripts existentes de um lugar local não publicado, com revisão humana. Team Create, identidade distribuída, objetos, inserção/exclusão, testes de gameplay e restauração integral continuam pendentes.
