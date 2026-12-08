# Roblox para quatro IAs — 0.4

## Escopo

O humano da central compartilha um Studio de referência em Recursos e reservas. As quatro IAs analisam essa mesma sessão pelo gateway; as três desenvolvedoras podem registrar propostas. Coordenadora/apoio não propõem. Só o humano da central aplica após revisar autoria, motivo, diff e versões. Integrantes acessam código/histórico compartilhados, mas não selecionam nem aplicam e seu Studio próprio não recebe comandos.

Escrita só em ModuleScript existente de lugar local não publicado. Publicados/Team Create ficam em leitura e preparação de propostas sem aplicação. Isso permite avançar no fluxo das quatro IAs sem presumir identidade equivalente entre Studios, sincronização Team Create ou exclusão distribuída ainda não comprovadas.

| Papel | Ferramentas gerenciadas | Escrita |
|---|---|---|
| Desenvolvedora principal | team_consult, team_ask_peer, team_status, studio_catalog, studio_read, studio_propose | Só prepara proposta |
| Coordenadora | studio_catalog, studio_read | Nenhuma |
| Apoio de uma desenvolvedora | studio_catalog, studio_read | Nenhuma; sem repassar ajuda |
| Humano da central | Interface local, seleção e revisão | CAS local de teste, após revisão |
| Humano integrante | Interface e referência compartilhada | Nenhuma nesta etapa |

## Proteção

Cada tarefa continua obrigada a consultar a coordenadora antes de avançar. Uma leitura gera recibo por membro/tarefa/boot/geração/sessão/script/hash. Conhecer o hash de uma colega não autoriza propor. O servidor relê a fonte antes de preparar e vincula a proposta ao contexto real, sem aceitar identidade/autoria fornecidas pelo agente.

shareId aleatório e nonce da seleção mudam ao selecionar novamente, mesmo no mesmo Studio. Reinício exige selecionar e propor novamente. Tarefa encerrada com falha, revogação ou substituição de boot/geração impedem nova proposta/aplicação. Antes de despachar, a aplicação revalida contexto e hash; reserva exclusiva e journal applying duráveis precedem a rede. O callback nativo compara a fonte completa e prazo a cada tentativa; o backend relê o resultado e guarda versões.

Propostas alternativas não reservam permanentemente sistemas. A reserva cobre a aplicação; propostas concorrentes sobre a mesma base são alternativas para revisão. Depois de uma aplicação, as restantes precisam de nova leitura/reconciliação. Escritas em scripts diferentes podem prosseguir independentemente. Uma operação applying/uncertain bloqueia o recurso após crash, timeout ou expiração, sem repetição automática.

O fechamento aguarda aplicações locais em andamento antes de fechar o banco da central. Revogar acesso impede despachos novos; não é possível recolher um comando já enviado. Edições manuais/clientes externos continuam fora da exclusão do aplicativo; a comparação da fonte detecta divergência no alvo. Não há ferramenta de Luau arbitrário, aplicar, publicar, Open Cloud, inserir ou excluir para nenhuma IA.

## Provas de 07/12/2026

- 52 testes convencionais: escopos, privacidade, correlação, persistência, autoria, base, concorrência, sessões, revogação em voo, encerramento, bloqueio de incerteza e proibição de controle pelo integrante.
- `pnpm test:team:roblox`: HTTP real e três processos, IA/Studio simulados explicitamente; três propostas, duas ajudas, uma aplicação, duas recusas por base obsoleta e restauração auditada.
- `pnpm test:team:roblox:codex --studio=ID`: três executores em processos separados, quatro papéis Codex reais e um Studio real. Mesmo fluxo passou; inventários confirmaram seis ferramentas na desenvolvedora e duas na coordenadora/apoio. Todos usaram apenas o login local de Diego.
- `pnpm test:team:ui`: Electron real com IA/Studio simulados. Seleção compartilhada, diff/autoria, ausência de escrita antes da aprovação e aplicação pela interface passaram.

Na prova de Studio real, somente a fixture descartável GameDevTeamGatewayTest foi criada na Baseplate vazia Place3, local não publicada. Nenhuma proposta alterou a fonte antes da aprovação representada pelo harness; a prova não alegou cliques humanos reais. Após restaurar a fonte por nova operação guardada/auditada, removemos só essa fixture com checagens de identidade, atributo e fonte. A Baseplate retornou a zero scripts. Relatórios privados em .local, sem fontes do jogo ou credenciais no Git.

O script real exige uma fixture com prefixo de fonte `-- GameDev AI Studio: fixture descartável de integração` e não a cria automaticamente. Nunca apontar para jogo real. A restauração recusa fonte externa inesperada ou operação incerta; não força rollback sobre edição humana.

## Ainda não validado

Três PCs físicos/contas individuais/TLS privado, três Studios de um jogo Team Create, replicação/Drafts, identidade persistente, objetos, criação/exclusão, backup integral e recuperação definitiva de incerteza. Não liberar escrita distribuída com base nas provas de referência central. [Decisão](DECISIONS/002-team-studio-reference.md).
