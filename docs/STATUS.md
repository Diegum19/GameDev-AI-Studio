# Continuidade — prévia 0.2, 07/12/2026

## Decisão recente de Diego

A IA desenvolvedora deve SEMPRE consultar automaticamente a coordenadora. Não é o humano que aciona a consulta. As IAs podem discutir e pedir ajuda. O humano pode acompanhar a sala coletiva ou falar em um chat privado separado com a coordenadora. Esse fluxo foi implementado; o antigo checkbox e o resumo digitado pelo humano foram removidos.

## Implementado e validado

- Gateway Roblox conectado diretamente ao MCP oficial, com catálogo e leitura reais.
- Fonte completa, identidade de sessão e hash; proposta com diff real, motivo e snapshots.
- Aplicação humana revisada somente em ModuleScript existente de lugar local não publicado.
- Comparação da fonte no callback nativo UpdateSourceAsync; reserva exclusiva com geração e journal antes da rede; verificação posterior.
- Resultado incerto bloqueia o recurso mesmo após expirar; nenhuma repetição automática.
- Coordenação inicial obrigatória, team_consult para discutir mais, persistência de correlação e limite de quatro consultas por tarefa.
- Chats privados de desenvolvedora e coordenadora, separados da sala coletiva.
- Processos Codex distintos e capacidades MCP distintas. Nenhum agente tem ferramenta de aplicar/execute_luau/Open Cloud.

23 testes convencionais passaram. Prova real de escrita, proposta obsoleta e corrida antes do callback passou no Studio local Place1. Apenas o ModuleScript GameDevGatewayTest foi criado para o teste e sua fonte foi restaurada ao final. A prova com IA real confirmou consulta automática antes da proposta e nenhuma escrita antes da revisão humana. Resultados locais detalhados ficam em .local, fora do Git.

Instalador 0.2 gerado; smoke do executável empacotado confirmou SQLite, login ChatGPT e carregamento obrigatório das ferramentas do gateway. Ainda depende de Codex e MCP oficial instalados neste PC. Não foi feita instalação no sistema do usuário.

## Repositório e histórico

Diegum19/GameDev-AI-Studio está privado. O histórico remoto original de Diego é preservado. Envio pelo conector GitHub, já que o Git local não tem credencial para fetch/push direto. Os objetos de commit recebidos do conector são importados com verificação SHA; árvore e branch local permanecem alinhadas. Snapshots de preparação local ficam em branches local-foundation/local-sync-*.

## Limites e próximos trabalhos

A validação é em um único Studio local. Jogos publicados/Team Create continuam somente leitura. GetDebugId não é identidade persistente ou distribuída. Não conectar os PCs dos amigos antes de validar autenticação, identidade e replicação. Ainda pendem objetos, inserção/exclusão, dependências avançadas, recuperação definitiva de resultados incertos, restauração/backup integral e instalador final com runtime integrado e dois modos.

A consulta automática gera resumo técnico por IA: não encaminha todo o histórico privado, mas não garante um filtro perfeito de qualquer dado pessoal em toda entrada. Chat privado da coordenadora não é publicado automaticamente.

Referências: PRODUCT_SPEC.md, docs/ARCHITECTURE.md, docs/ROBLOX_INTEGRATION.md e docs/SECURITY.md.
