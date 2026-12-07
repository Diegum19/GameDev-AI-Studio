# Arquitetura atual — prévia 0.2

Electron oferece interface sem Node no renderer, com sandbox, contextIsolation e trava de instância única. Um servidor HTTP escuta apenas em 127.0.0.1, em porta aleatória. A API humana usa um segredo distinto das capacidades dos agentes; Host, Origin, limites de texto e CSP são verificados.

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
