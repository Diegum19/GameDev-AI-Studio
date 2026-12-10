# GameDev AI Studio — Documento mestre de transferência para o Codex

**Idioma do projeto:** português do Brasil (pt-BR)  
**Responsável pelo projeto:** Diego  
**Equipe inicial:** três pessoas, em computadores Windows distintos; quatro agentes de IA (uma coordenadora e três desenvolvedoras).  
**Data de consolidação:** 7 de dezembro de 2026  
**Estado:** planejamento consolidado; protótipos anteriores relatados; aplicação própria ainda não implementada.  
**Repositório pretendido:** `gamedev-ai-studio`, privado, na conta ou organização GitHub autorizada por Diego.

> Este documento transfere o contexto essencial de uma longa conversa do ChatGPT para o Codex. Ele é a referência inicial de requisitos e decisões, não uma exportação literal do chat. Os projetos externos e suas licenças precisam ser verificados antes de reutilizar código. Os resultados anteriores descritos como relatados não equivalem a testes independentes da futura aplicação.

## Imagens nas conversas — 09/12/2026

Diego pediu fotos e prints, incluindo Ctrl+V, para orientar o desenvolvimento. Imagens devem chegar como entrada visual real ao provedor escolhido, acompanhar a mesma conversa ao trocar de provedor e manter privacidade entre integrantes/salas. A consulta automática à coordenadora não anexa imagens privadas à sala coletiva. Rascunhos também são separados por conversa. [Implementação e limites da 0.18](docs/CHAT_IMAGES_018.md).

## Destino adicional — 09/12/2026

Diego solicitou conectar GitHub para futuros jogos web/CrazyGames. Implementar destino separado do Roblox, repositórios privados, credencial protegida por jogo e fora dos portáteis/IAs, consulta obrigatória e revisão automática da única coordenadora, branch de trabalho com commits sem force-push, prévia isolada e exportação do build. Publicação continua humana. Não apresentar simulação REST como conexão validada com token real. [Fluxo e limites](docs/GITHUB_CRAZYGAMES_016.md).

## Decisão posterior — 08/12/2026

Diego autorizou construção e aplicação automática pelas desenvolvedoras em lugares publicados/Team Create. A única coordenadora consulta/revisa automaticamente; o humano dá ideias, acompanha e testa com Play. Este requisito substitui aprovação humana por alteração: a autorização é por projeto/Studio, com executor central, comparação das camadas editor/Source, CAS, reservas, versões e bloqueio de incerteza. Publicação para jogadores continua separada. Provas com contas/PCs independentes não foram substituídas por simulações. Edição/recuperação atualizadas: [Conclusão 0.15](docs/COMPLETION_015.md). Procedimento e limites atuais: [Construção 0.14](docs/CONSTRUCTION_014.md); o planejamento histórico abaixo permanece como origem.

## 1. Instrução inicial ao Codex

Assuma a responsabilidade técnica de desenvolver o **GameDev AI Studio**, um programa de colaboração para desenvolvimento de jogos com IAs. Diego participa principalmente das decisões, avaliação visual e testes no ambiente real. Faça o máximo possível de forma autônoma dentro das permissões concedidas, evitando instruções manuais repetitivas para o usuário.

1. Leia este documento por completo antes de começar.
2. Inspecione o ambiente local e as permissões disponíveis. Verifique Git, acesso GitHub, Codex e ferramentas de compilação; não presuma que estejam configurados só porque foram usados anteriormente.
3. Verifique se existe um repositório privado `gamedev-ai-studio`; se não existir e houver autorização e acesso suficientes, crie-o. Se já existir, preserve seu conteúdo e histórico. Não publique o código em repositório público.
4. Pesquise e audite os candidatos open source da seção 5, incluindo o código-fonte e a licença da revisão efetivamente utilizada. Escolha uma base principal, fundamente a escolha e reaproveite apenas módulos compatíveis. Não una vários aplicativos completos indiscriminadamente.
5. Transforme este documento em referência permanente no repositório, sem credenciais, e crie um roteiro verificável de implementação. Registre decisões arquiteturais e pendências em arquivos de projeto.
6. Implemente incrementalmente, escreva testes, execute verificações e registre resultados reais. Comece pelos riscos técnicos centrais (integração Codex, roteamento entre agentes e proteção das alterações), não apenas pela aparência.
7. Não altere o jogo real do Roblox durante a construção inicial. Use dados fictícios, um Studio de teste e operações de leitura até haver aprovação explícita e critérios de segurança satisfeitos.
8. Responda em português do Brasil. Seja claro sobre o que está pronto, o que é simulado, o que está bloqueado e o que depende de ação de Diego. Não prometa que o programa completo estará pronto em algumas horas.

## 2. Visão do produto

Criar um aplicativo Windows próprio, bonito, simples de instalar e especializado no desenvolvimento colaborativo de jogos usando IA. Inicialmente o foco é Roblox Studio, mas o núcleo da aplicação deve suportar vários projetos e permitir futuras integrações com outros motores de jogos.

O objetivo não é criar um modelo de IA do zero, nem substituir o Roblox Studio. É utilizar o Codex como motor de desenvolvimento e construir uma camada de colaboração, memória e segurança acima dele.

### Princípios inegociáveis

- Três humanos podem trabalhar juntos em qualquer parte do mesmo jogo. **Não dividir permanentemente combate, inventário, missões ou outros sistemas entre pessoas.**
- Uma IA desenvolvedora por humano; uma quarta IA coordena, analisa dependências, revisa e resolve conflitos. A coordenadora não deve realizar alterações diretas no jogo por padrão.
- As IAs podem conversar naturalmente, questionar decisões, discutir soluções e pedir ajuda. Os humanos podem acompanhar e participar dessas conversas.
- As reservas são temporárias, por recurso e por operação de escrita, não por propriedade permanente de uma área do jogo. Leituras e discussão conjunta permanecem possíveis.
- Nenhum agente deve destruir, sobrescrever ou recriar silenciosamente um sistema que já funciona. Verificar versão, histórico, dependências e restrições antes de alterar.
- A memória importante não pode depender exclusivamente do contexto de uma conversa. Informações precisam persistir e ser consultáveis após reinícios, troca de sessões e compactação de contexto.
- O software deve ser utilizável pelos amigos sem configuração técnica trabalhosa, sem instalar adaptadores avulsos e sem aprovar comandos PowerShell de rotina repetidamente.
- Economizar tokens: operações determinísticas de reserva, validação e auditoria ficam a cargo do software. A IA é acionada para planejamento, programação, revisão e decisões que requerem raciocínio.
- Meta de custo: nenhuma nova mensalidade obrigatória além das assinaturas ChatGPT já existentes. Não assumir que limites, planos gratuitos ou licenças sejam ilimitados ou permanentes.

## 3. Cenários de uso que definem o produto

### 3.1. Trabalho simultâneo e ajuda mútua

Diego e um amigo trabalham no mesmo sistema de combate. A IA do amigo já possui uma reserva de escrita do script `CombatAnimations`. Diego pode pedir à sua IA que analise o script, converse com a IA do amigo e proponha uma solução. Se Diego precisar editar o mesmo recurso, a aplicação deve solicitar transferência ou liberação da reserva; não deve permitir duas escritas conflitantes.

Trabalhos independentes em scripts diferentes do mesmo sistema podem acontecer simultaneamente. A coordenadora identifica dependências e propõe a ordem de integração quando necessário.

### 3.2. Preservação de sistemas existentes

Uma desenvolvedora recebe a tarefa de acrescentar armas ao inventário. Antes de editar `InventoryService`, deve saber que há uma versão estável, funções utilizadas por equipamentos e testes registrados. Deve ler a versão real e conferir as dependências. Alterações que quebrem um contrato público ou atinjam um recurso protegido exigem revisão adicional. A solução deve favorecer uma alteração incremental, não uma reimplementação completa sem justificativa.

### 3.3. Discussões naturais

Na sala coletiva, uma IA propõe modificar uma função; outra contesta porque conhece uma dependência. A coordenadora esclarece, os humanos podem intervir e uma decisão é registrada. Esta experiência é uma das coisas mais valorizadas por Diego nos testes com o Switch Console. Preservar esse caráter natural, sem transformar todo diálogo em mensagens mecânicas de autorização.

### 3.4. Conversas individuais

Cada pessoa envia uma tarefa em seu chat privado. Seu agente pode consultar a coordenadora, receber a resposta, continuar o trabalho e responder no chat privado de origem, sem perder a sessão nem exigir que o humano encaminhe mensagens. O histórico compartilhado registra decisões técnicas e eventos relevantes, mas não deve expor automaticamente o conteúdo privado do chat.

### 3.5. Recuperação

Se uma mudança introduzir um erro, a equipe consulta a versão anterior e o diff, identifica autor e tarefa, verifica o impacto e solicita restauração controlada. Uma restauração é uma nova alteração auditada, sujeita às mesmas regras de versão e reserva; não apaga o histórico.

## 4. Histórico das experiências e pontos de partida

### 4.1. Ambiente conhecido de Diego

- Windows; computador usado anteriormente no Switch chamado Oprekin-PC.
- Roblox Studio e MCP oficial já configurados e testados anteriormente para leitura do mapa e de objetos.
- Codex CLI anteriormente identificado como versão `0.172.0`, autenticado via conta ChatGPT; verificar versão atual e `codex login status` no ambiente de desenvolvimento.
- O MCP `Roblox_Studio` aparecia habilitado na configuração local. Testes de leitura já foram bem-sucedidos em ambiente anterior; isso não garante o funcionamento na futura aplicação.
- Discord instalado. Não é requisito inicial da aplicação.
- Switch Console já instalado; a interface exibiu v0.41.1, enquanto um diagnóstico anterior mencionou um componente/runtime v0.32.1. Não presumir que os números representem o mesmo componente; verificar se necessário.
- Tailscale foi considerado para acesso remoto privado; não há confirmação neste documento de que todos os PCs já estejam conectados.
- A equipe usa contas ChatGPT; a intenção é aproveitar a autenticação nativa do Codex, com login individual, sem chave de API paga por padrão. A elegibilidade e os limites dos planos devem ser confirmados.
- O acesso do GitHub e a autorização de gravação precisam ser verificados; não presumir que o conector de leitura do ChatGPT conceda acesso de escrita ao Codex.

### 4.2. Testes com Switch Console

Agentes existentes, criados sem alterar o jogo real:

- `Roblox-Coordinator` (coordenadora)
- `Roblox-Developer-Diego` (desenvolvedora)
- `switch-buddy-diego` (assistente de configuração)
- Sala coletiva: `Roblox AI Studio`
- Documentos: `Painel de Coordenação — base` e `Painel de Coordenação — ativo (Roblox-Coordinator)`.

O que os prints e relatórios anteriores demonstraram em simulação:

- Mensagens direcionadas entre desenvolvedora e coordenadora sem encaminhamento humano.
- Solicitação, concessão e liberação de uma reserva fictícia de `ServerScriptService/CombatService`.
- Recusa de uma segunda solicitação quando o recurso estava reservado para um agente fictício.
- Atualização do documento compartilhado e registro de conflitos.
- Diálogo natural: uma IA questionou uma aparente contradição, a coordenadora esclareceu e a outra aceitou a decisão. Diego quer conservar essa experiência.

Problemas encontrados:

- Uma sessão gerenciada atendia a uma sala por vez; os agentes relataram desconexões ao entrar em outra sala, com risco de interromper trabalho.
- O resultado de tarefas iniciadas no chat privado aparecia na sala coletiva, e não automaticamente no chat original.
- A configuração do MCP personalizado nas sessões gerenciadas falhou, tanto com configuração global temporária quanto com tentativas em uma sessão nova. A sessão apresentava o MCP oficial Roblox, mas não `roblox_coordination`. Foi levantada a hipótese de `CODEX_HOME` isolado e configuração própria do runtime; não houve resolução definitiva.
- Um erro de sintaxe TOML temporário foi corrigido e a credencial de teste correspondente foi invalidada, segundo o relatório. Não reproduzir nenhum segredo de logs antigos.
- A integração de agentes externos exigiria adaptadores, registro de identidade e manutenção adicionais. Diego não quer que os amigos instalem componentes personalizados separadamente.
- Reservas por instruções textuais não constituem bloqueio técnico obrigatório do Roblox Studio.

**Decisão atual:** não continuar insistindo na adaptação do Switch instalado. Aproveitar o que funciona (conversas naturais e organização) como referência ou código compatível, mas construir uma aplicação própria. Preservar os agentes e documentos já existentes; não é necessário removê-los para criar o novo programa.

### 4.3. Protótipo de coordenação anterior

O Switch Buddy relatou ter criado e testado um servidor local PowerShell usando `HttpListener`, SQLite via `winsqlite3` e MCP Streamable HTTP, com autenticação individual, operações de reserva, idempotência, tarefas, mensagens, histórico e uma API para painel. Arquivos relatados:

- `CoordinationMcp.ps1`
- `Start-CoordinationMcp.ps1`
- `Stop-CoordinationMcp.ps1`
- `tests/Smoke.ps1` (ou `Smoke.ps1` conforme a distribuição)
- `README.md`

O teste simulado concorrente teria concedido exatamente uma reserva a duas solicitações do mesmo recurso; também foram relatados testes de persistência após reinício. O serviço foi encerrado após os testes; a conexão real das duas IAs e o acionamento automático da coordenadora não foram validados. As portas utilizadas eram apenas de loopback (por exemplo `127.0.0.1:18766`), não serviços ativos confirmados.

Esses arquivos não foram incorporados a este documento e precisam ser localizados/fornecidos e auditados antes do reaproveitamento. Um caminho de trabalho anteriormente informado foi `C:\Users\Diego\.switch\agents\localhost-64953\switch-buddy-diego`; verificar sua existência e acessar somente arquivos autorizados, sem procurar ou copiar credenciais internas.

A proposta intermediária de chamadas HTTP via PowerShell evitaria configurar MCPs, mas ainda poderia gerar aprovações frequentes e não foi adotada como arquitetura final. Não repetir essa solução como requisito obrigatório para os usuários.

### 4.4. Integração anterior no ChatGPT

Uma integração de painel chamada Roblox AI Studio foi consultada e retornou listas vazias de reservas, alterações e recados. A ação era de leitura. Não se confirmou que ela estava conectada ao servidor PowerShell. Considerá-la opcional, não uma dependência da nova aplicação.

## 5. Pesquisa open source: candidatos e estratégia de reaproveitamento

Links abaixo foram levantados em conversas anteriores e servem como **candidatos a auditoria**, não uma lista de dependências aprovada. Confirmar existência, manutenção, licença efetiva, arquitetura, compatibilidade com Windows e capacidade real de execução antes de escolher. Alguns nomes/recursos vieram de descrições públicas, não de compilação ou auditoria do código.

| Projeto | Repositório | O que investigar/aproveitar |
|---|---|---|
| T3 Code | https://github.com/pingdotgg/t3code | Base principal candidata: interface desktop/web, gerenciamento de projetos, threads Codex, execução remota, empacotamento. |
| Switch Console | https://github.com/sandbox-quantum/switch | Experiência de salas, menções, diálogo entre agentes, documentos e colaboração humana. Investigar causa das limitações de sessão. |
| Concord MCP | https://github.com/get-concord-ai/concord-mcp | Memória de decisões, coordenação, conflitos, ownership temporário, handoff. |
| CodexMonitor | https://github.com/Dimillian/CodexMonitor | Sessões, streams de eventos, recuperação, aprovações, indicadores de uso. |
| Agent Room | https://github.com/rainyflash/agent-room | Comunicação entre computadores e agentes, notificações, reconexão. |
| OpenAgents | https://github.com/openagents-org/openagents | Colaboração entre humanos e agentes, salas, threads, revisão e fluxos. |
| RelayBrain | https://github.com/prakrititz/relayBrain | Investigar reservas, sincronização de alterações e dependências. |
| Multiagents | https://github.com/zetbrush/multiagents | Investigar roteamento, recuperação de agentes e revisão. |
| Flock Code | https://github.com/theflock-labs/flock-code | Investigar interface visual e organização do conhecimento. |
| Coordinaut | https://github.com/LevDomasnih/coordinaut | Investigar reservas temporárias e transferências de trabalho. |
| Cezar | https://github.com/open-mercato/cezar | Investigar gerenciamento de agentes e workflows. |
| MultiCodex | https://github.com/vincentkoc/multicodex | Investigar compartilhamento e gerenciamento de sessões. |
| Codex oficial | https://github.com/openai/codex | Motor e protocolo App Server, autenticação, threads, eventos e aprovações. |

Outras referências a consultar:

- Codex: https://developers.openai.com/codex/
- Codex App Server: https://developers.openai.com/codex/app-server/ (confirmar URL atual)
- Codex MCP: https://developers.openai.com/codex/mcp/
- Switch: https://docs.switchagents.ai/
- Roblox Creator Hub: https://create.roblox.com/docs/ (pesquisar MCP oficial, colaboração, Drafts Mode e versionamento)
- Tailscale: https://tailscale.com/kb/ (rede privada, identidade, ACLs/grants e condições do plano)

### 5.1. Como escolher a base

Preferência preliminar, não decisão definitiva: T3 Code como candidato a base de interface/runtime; Switch e Agent Room como referências de conversas; Concord como candidato de memória/coordenação; CodexMonitor como referência de sessões. A alternativa de partir de uma base pequena construída diretamente sobre o Codex App Server também deve ser comparada se os forks introduzirem demasiada complexidade.

Avaliar por evidência concreta:

1. Licença e possibilidade de modificar/distribuir, inclusive em uso comercial futuro; compatibilidade entre licenças.
2. Integração real com Codex App Server e login ChatGPT, sem depender de API paga.
3. Sessões persistentes e múltiplos chats roteáveis, incluindo eventos assíncronos e aprovações interativas.
4. Execução em Windows, conexão remota, facilidade de build e empacotamento.
5. Facilidade de inserir uma camada obrigatória de proteção das ferramentas Roblox e um banco de coordenação.
6. Maturidade, testes, manutenção, dependências e segurança.
7. Facilidade de traduzir e customizar interface sem manter um fork desnecessariamente enorme.

A licença MIT do T3 Code e a presença de Commons Clause na licença do Switch foram mencionadas anteriormente; **não assumir que sejam válidas para todas as revisões ou componentes**. Commons Clause pode restringir comercialização. Ler a licença e avisos de cada revisão, inclusive dependências, antes de copiar qualquer código. Se a licença não for compatível com a distribuição pretendida, usar o projeto apenas como referência de comportamento ou excluí-lo. Não copiar material proprietário nem marcas/logos de terceiros. Registrar autoria, revisão/commit, origem, licença e arquivos incorporados em `THIRD_PARTY_NOTICES.md`.

Não se confirmou a identidade dos projetos chamados verbalmente de “Flip” e “Agent Home”; não inventar repositórios com esses nomes. Fazer nova pesquisa se forem relevantes.

### 5.2. Entregável inicial da pesquisa

Criar `docs/REUSE_AUDIT.md` com comparação, links, revisões, evidências do código, funcionalidades existentes, limitações, licenças, esforço de integração, riscos e decisão justificada. Escolher **uma** base principal. Não agregar todos os repositórios inteiros por obrigação.

## 6. Requisitos funcionais

### 6.1. Projetos e identidades

- Criar, abrir e arquivar vários jogos; cada um com identificador, permissões, agentes, memória, histórico e dados separados.
- Três membros humanos inicialmente; extensível a outros integrantes.
- Uma identidade autenticada por agente e associação explícita com o humano responsável.
- Papéis de administrador, desenvolvedor e coordenadora; controles de acesso aplicados no servidor, não apenas na interface.
- Coordenadora com visão global das tarefas, alterações, dependências e conflitos, sem escrita direta no jogo por padrão.
- Nenhum sistema tem dono permanente. A alocação de trabalho muda conforme as necessidades.

### 6.2. Conversas e agentes

- A equipe pode trabalhar com uma, duas ou três desenvolvedoras ativas. Não exigir que todos estejam online. Uma colega ociosa pode receber ajuda técnica automaticamente, consultando antes a coordenadora; uma colega offline não bloqueia o trabalho das demais. Ausência ou interrupção de ajuda deve ser explícita, sem inventar resposta nem reiniciar turnos automaticamente. O painel distingue presença do PC, trabalho próprio e ajuda a colegas. Agentes ociosos não geram turnos de modelo por iniciativa de um temporizador.

- Decisão esclarecida por Diego em 07/12/2026: a própria IA desenvolvedora deve SEMPRE consultar automaticamente a coordenadora antes de prosseguir com a tarefa. Nenhum botão ou resumo digitado pelo humano deve ser exigido para iniciar essa consulta. As IAs podem continuar a discussão e pedir ajuda; humanos acompanham e participam da sala coletiva.
- Além do chat com a desenvolvedora e da sala coletiva, oferecer conversa privada independente entre o humano e a coordenadora.
- Chat individual e chat coletivo, threads e menções.
- Mensagens naturais entre humanos e IAs; IAs podem debater, questionar, consultar e ajudar umas às outras.
- Preservar ID da conversa, origem, destinatário, tarefa e correlação da mensagem de resposta.
- Respostas de uma consulta assíncrona voltam à sessão/chat apropriado sem desconectar a sessão anterior.
- Persistir histórico, exibir atividade e permitir retomar conversas depois de reinício.
- Acionar agentes somente quando necessário; roteador/fila convencional para solicitações, com entrega idempotente, tentativas limitadas, backoff e reconexão.
- Limitar conversas recursivas entre agentes: evitar confirmações redundantes, respostas a si mesmo e loops; permitir pausa/cancelamento humano.
- Exibir aprovações de ações de risco no aplicativo, com contexto, escopo, agente e resultado. Não contornar sandbox nem desativar segurança globalmente.

### 6.3. Reservas de recursos

- Registro canônico por jogo e recurso: identidade estável, caminho Roblox, tipo, versão e estado; caminhos podem mudar e nomes duplicados precisam ser tratados.
- Reservas exclusivas de escrita, temporárias e transferíveis; leitura compartilhada quando segura.
- Concessão/recusa/liberação/transferência executadas de forma transacional, sem intervenção da IA em casos simples.
- Lotes de recursos reservados atomicamente ou estratégia explícita para evitar deadlocks e conflitos de recursos-pai/filho.
- Tratar perda de conexão, expiração e renovação: um agente desconectado não pode continuar a escrever com uma reserva vencida. Usar identificador/geração da reserva (fencing) e validar no momento da operação.
- Permitir visualizar titular, motivo, tarefa, início, estado, versão esperada e possibilidade de solicitar ajuda/transferência.
- Coordenadora pode revisar conflitos complexos; não pode ignorar regras transacionais de exclusividade.

### 6.4. Memória e qualidade

- Catálogo de scripts, módulos, objetos e sistemas.
- Histórico de mudanças e decisões: quem, quando, o quê, por quê, tarefa vinculada, estado antes/depois, validação e efeitos esperados.
- Estado separado de reserva: planejado, em desenvolvimento, em testes, validado em determinada versão, com problema; restrição de edição (normal/protegido/crítico) independente do estado de qualidade.
- Mapear dependências de código, eventos, RemoteEvents/RemoteFunctions, módulos, serviços e contratos; diferenciar dependências observadas, inferidas e confirmadas. Não afirmar que a análise automática detecta todas as dependências dinâmicas de Luau.
- Identificar sistemas funcionando e funções públicas que precisam ser preservadas. Exigir revisão para mudanças de contrato ou recursos críticos.
- Registrar erros conhecidos, tarefas pendentes, documentação, testes e evidências de validação.
- Consultas compactas e relevantes para a IA antes de cada tarefa; não enviar todo o histórico a cada mensagem.
- Um resultado marcado “validado” deve estar ligado a uma versão específica e aos testes efetivamente realizados, não à afirmação subjetiva do agente.

### 6.5. Histórico, diff e recuperação

Diego pediu explicitamente um diff como no GitHub: números verdes de linhas adicionadas e vermelhos de linhas removidas, por arquivo e no total. Exemplo visual fictício: `CombatService.lua +124 −32`, `InventoryService.lua +86 −15`. Mostrar código antigo e novo em modo unificado ou lado a lado, com números de linhas e destaque de contexto. Permitir expandir arquivos, filtrar por pessoa/IA/tarefa/data e consultar versões anteriores.

- Calcular diff a partir de snapshots reais antes/depois, não de estimativas feitas pela IA.
- Tratar arquivo novo, exclusão, renomeação, objetos e propriedades (diff estruturado), além de scripts de texto.
- Guardar autor, agente, versão/base, descrição e resultado dos testes.
- Criar backup antes de escrita; verificar a alteração efetivamente aplicada e guardar snapshot posterior.
- Restauração requer reserva, verificação de versão, validação e nova entrada de auditoria. Não confundir backup de script com backup integral de um lugar Roblox.
- Usar armazenamento interno/versionamento do programa para os jogos. Git/GitHub e Rojo **não** são requisitos para os jogos da equipe.

## 7. Integração Codex e arquitetura proposta

Esta arquitetura é uma hipótese inicial a validar, não uma implementação concluída. Escolher stack após auditoria dos candidatos. Preferir uma base com runtime já funcional em Windows e suporte a streaming de eventos; evitar reescrever o Codex.

```mermaid
flowchart TD
    H1[Diego] <--> D1[App desenvolvedor 1 / Codex local]
    H2[Amigo 1] <--> D2[App desenvolvedor 2 / Codex local]
    H3[Amigo 2] <--> D3[App desenvolvedor 3 / Codex local]
    D1 <--> S[Servidor central autenticado]
    D2 <--> S
    D3 <--> S
    S <--> C[Codex coordenadora]
    S <--> DB[Memória, filas, reservas e versões]
    D1 --> P1[Gateway Roblox local 1]
    D2 --> P2[Gateway Roblox local 2]
    D3 --> P3[Gateway Roblox local 3]
    P1 <--> S
    P2 <--> S
    P3 <--> S
    P1 --> R1[Roblox Studio 1]
    P2 --> R2[Roblox Studio 2]
    P3 --> R3[Roblox Studio 3]
    R1 --- G[Mesmo jogo / Team Create]
    R2 --- G
    R3 --- G
```

### 7.1. Runtime de IA

Investigar o **Codex App Server** oficial como motor, pois foi identificado como uma forma documentada de integrar threads, turnos, eventos e aprovações a um aplicativo. Confirmar protocolo atual e compatibilidade com a versão local. Usar autenticação nativa do Codex via ChatGPT quando suportada pelo fluxo oficial; cada pessoa deve poder utilizar sua própria conta e limites, sem copiar tokens entre máquinas, burlar limites ou embutir segredos em código.

A coordenadora pode usar uma sessão própria no servidor. Diego poderá escolher a conta/ambiente autorizado para ela; não pressupor que contas diferentes possam compartilhar credenciais. O programa deve continuar funcionando em operações convencionais mesmo quando um agente atinge seu limite, com estado claro e sem novas escritas não autorizadas.

### 7.2. Servidor central

- API autenticada e canal de eventos (por exemplo WebSocket/SSE, a decidir).
- Roteamento de mensagens, persistência de tarefas, locks, auditoria, snapshots, decisões e informações dos agentes.
- Banco transacional; SQLite pode servir ao MVP com um único servidor escritor e política de backup/migração. Reavaliar se os requisitos de implantação exigirem outra tecnologia.
- Identidade, autorização por projeto, idempotência, validação de entrada, log estruturado sem segredos, rate limiting, proteção de dados privados.
- Interface de status, saúde, recuperação de filas e reconexão.
- Não abrir portas públicas nem usar túnel público por padrão.

### 7.3. Integração local transparente

O aplicativo do desenvolvedor deve conter os componentes necessários para conectar ao Codex, servidor central e Studio local. Não obrigar os amigos a instalar manualmente um adaptador próprio, MCP personalizado separado ou executar comandos de rotina em PowerShell. Se componentes internos forem necessários, distribuí-los como parte do instalador único e explicar suas permissões. Configuração do MCP oficial e acesso ao Studio devem ser confirmados por uma verificação guiada.

## 8. Proteção técnica de Roblox: requisito crítico

O MCP oficial do Roblox deve ser a integração principal, preservando o máximo possível de recursos úteis, mas **uma reserva só protege de fato se toda escrita gerenciada passar por um mecanismo que a valide**.

Não permitir que as IAs tenham ao mesmo tempo acesso irrestrito ao MCP bruto de escrita e a um gateway supostamente obrigatório. Investigar uma camada proxy/gateway MCP local, com uma lista de ferramentas permitidas e classificação real das operações. O gateway pode delegar operações seguras ao MCP oficial e controlar mutações. A capacidade de interpor esse gateway precisa ser demonstrada no ambiente real; não prometer que uma mera instrução textual garante segurança.

### 8.1. Fluxo mínimo de edição

1. Identificar jogo, recurso, agente, tarefa e versão-base.
2. Consultar metadados e dependências relevantes; ler a versão atual do Studio.
3. Obter a reserva exclusiva apropriada; validar restrições de edição e, se necessário, decisão da coordenadora/aprovação humana.
4. Guardar snapshot anterior recuperável e validar novamente versão e geração da reserva imediatamente antes de escrever.
5. Aplicar uma alteração de escopo limitado; negar se o servidor estiver indisponível, a reserva não for válida ou a base estiver obsoleta.
6. Reler o recurso, conferir resultado, armazenar snapshot/diff e evento de auditoria.
7. Executar testes adequados e registrar resultado vinculado à versão. Atualizar dependências e estado.
8. Liberar/transferir reserva ao final. Se o resultado da operação for incerto (falha, crash ou timeout), reconciliar estado antes de permitir outra edição.

### 8.2. Riscos que precisam ser testados

- Execução arbitrária de Luau, scripts em lote, criação/exclusão/movimentação de instâncias e outras ferramentas que possam alterar recursos indiretamente.
- Acesso alternativo pelo shell, ferramentas MCP brutas, automação de UI ou outras permissões. Limitar rotas de escrita disponíveis ao agente; avaliar ameaça e documentação das exceções.
- Edições manuais dos humanos no Studio podem escapar do gateway. Não alegar bloqueio universal delas. Detectar divergência/versionamento quando viável e usar políticas de equipe, testes, backups e recursos nativos de colaboração.
- Replicação e concorrência do Team Create podem introduzir atraso ou alterações externas entre leitura e escrita. O servidor de reservas não é por si só uma transação distribuída com Roblox. Investigar garantias reais do Studio e estratégias de reconciliação.
- Identidade estável dos objetos, caminhos que mudam, nomes duplicados, exclusão de recursos-pai e múltiplos alvos.
- Reservas vencidas, perda de rede, duas tentativas de escrita simultâneas, duplicação de mensagens e reinícios no meio da operação.
- Diferença entre ler/testar e executar ações com efeitos persistentes. Bloquear operações de escopo desconhecido ou de risco até existir validação adequada.

A proteção de escrita gerenciada por IA deve ser verificável. Se não for possível fechar todos os caminhos, apresentar os limites de forma explícita e manter o modo de escrita restrito. Não usar o jogo real como ambiente de experimentação.

## 9. Interface visual e experiência de uso

Interface inteiramente em **português do Brasil**, identidade visual própria (não copiar simplesmente a aparência do Switch ou do T3 Code), moderna, elegante, clara e consistente. Diego quer algo mais bonito que as capturas dos projetos existentes. Evitar excesso de cartões coloridos e informação dispersa; hierarquia clara, boa tipografia, temas claro e escuro, acessibilidade, estados vazios e mensagens de erro úteis.

### 9.1. Telas principais

| Tela | Conteúdo |
|---|---|
| Início / projetos | Seleção de jogo, criação de projeto, conexão, estado geral e atividades recentes. |
| Painel do jogo | Agentes, tarefas, reservas, conflitos, mudanças recentes, estado de testes, dados reais. |
| Conversas | Chats privados, sala geral, threads, menções, streaming, atividades de ferramenta, aprovações e discussão natural. |
| Agentes | Nome, responsável, estado, tarefa, conexão, sessão, histórico e utilização do Codex quando disponível. |
| Recursos / scripts | Árvore do jogo, pesquisa, caminho, versão, titular temporário, dependências, proteção e ações permitidas. |
| Alterações | Diff verde/vermelho, totais `+` e `−`, autor, horário, tarefa, comparação de versões e recuperação. |
| Memória | Decisões, documentação, problemas, restrições e informações duráveis com pesquisa. |
| Dependências | Mapa visual navegável, origem/confiança das relações e avisos de impacto. |
| Tarefas | Fila, atribuição dinâmica, colaboração, progresso baseado em marcos, histórico. |
| Testes | Testes por versão, execução, resultados, erros e evidências. |
| Configurações | Idioma, tema, contas, servidor, segurança, permissões, integração Studio, backups e diagnóstico. |

Ações de interface devem funcionar de verdade. Não usar números, agentes online, testes aprovados, indicadores de progresso ou diffs fictícios como se fossem dados reais. Demonstrações devem estar claramente identificadas como simulação. Indicadores de tokens/limites devem distinguir janela de contexto, utilização do plano e métricas efetivamente expostas pelo runtime; mostrar indisponível quando não houver dados confiáveis.

## 10. Instalação, rede e custo

Priorizar um **único instalador Windows**, com seleção de modo:

- **Servidor:** computador de Diego inicialmente. Banco, API, filas, painel, coordenadora e também desenvolvedora de Diego quando configurada.
- **Desenvolvedor:** computadores dos amigos. Interface, login próprio do Codex, integração local Roblox e conexão segura ao servidor. Componentes internos necessários são empacotados, não distribuídos como vários instaladores manuais.

Fluxo pretendido: instalar → escolher modo → entrar na própria conta quando necessário → conectar ao servidor → verificar Roblox Studio → abrir jogo. Tornar diagnóstico e atualização simples; preservar banco e configurações nas atualizações. Não exigir que amigos usem GitHub, Rojo ou Switch Console para desenvolver jogos na aplicação própria.

Tailscale é candidato à rede privada entre as casas, com configuração inicial guiada e permissões restritas aos serviços necessários. Pode exigir instalação do próprio Tailscale caso não exista rede privada adequada; não prometer zero componentes externos antes da validação. Verificar condições de uso do plano gratuito, especialmente se o projeto tornar-se comercial. Autenticar também na aplicação, não confiar apenas na rede. TLS e credenciais individuais conforme a arquitetura; não publicar portas na internet.

Se o computador servidor estiver desligado, coordenação, novas reservas e escritas gerenciadas dependentes do servidor ficam indisponíveis. Exibir estado e falhar de forma segura. Preparar futura migração para máquina dedicada/hospedagem, sem contratar serviços pagos sem aprovação. A meta de custo é R$ 0 de mensalidade adicional, não uma garantia de custo zero de energia, infraestrutura ou assinaturas futuras.

## 11. GitHub e processo de desenvolvimento do aplicativo

Usar Git/GitHub para desenvolver **o programa**, não obrigatoriamente os jogos. Criar repositório privado na conta/organização que Diego autorizar; não presumir acesso de escrita. Usar commits pequenos e claros, branches/PRs quando adequado, testes e revisão antes da integração. Não forçar push, sobrescrever histórico existente, publicar releases públicas nem enviar código sem autorização e compatibilidade de licença.

Estrutura documental recomendada (adaptável à base escolhida):

```text
README.md                  # instalação, uso, desenvolvimento e estado real
AGENTS.md                  # instruções permanentes para Codex no repositório
PRODUCT_SPEC.md            # este documento mestre, atualizado com decisões aprovadas
docs/ARCHITECTURE.md       # arquitetura validada e limites
docs/REUSE_AUDIT.md        # comparação dos projetos e evidências
docs/DECISIONS/            # decisões arquiteturais (ADRs)
docs/ROADMAP.md            # fases, critérios de aceite e pendências
docs/SECURITY.md           # ameaças, permissões, limites, gestão de segredos
docs/TEST_PLAN.md          # testes e critérios para liberar uso real
THIRD_PARTY_NOTICES.md     # licenças, créditos, revisões e origem
CHANGELOG.md               # mudanças efetivamente entregues
```

Não incluir arquivos de autenticação Codex, tokens GitHub/Switch/MCP, logs com segredos, bancos com dados privados, backups do jogo, arquivos `.env` reais ou credenciais de rede. Criar `.gitignore` e exemplos sem segredos. Manter documentação atualizada para que outra sessão Codex continue o trabalho sem depender do contexto integral do chat.

## 12. Roteiro incremental e critérios de aceitação

Não estimar a conclusão integral apenas pela quantidade de código disponível. Uma demonstração experimental é diferente de uma versão confiável. Executar as fases com entregáveis verificáveis e sem confundir protótipos com integração real.

### Fase 0 — Auditoria e fundação

- Confirmar acesso ao GitHub, ambiente, ferramentas, licenças e fontes.
- Compilar/executar a base escolhida em ambiente controlado; registrar versões e dificuldades.
- Escolher uma arquitetura e manter um documento de decisão.
- Provar integração com o Codex App Server local: login permitido, criação/retomada de thread, mensagem, eventos e aprovações.
- Aceite: código inicial versionado, documentação, testes básicos e nenhum dado sensível no repositório.

### Fase 1 — Comunicação real com duas IAs

- Criar coordenadora e desenvolvedora de Diego em ambiente de teste.
- Chat privado, sala coletiva, mensagens naturais, roteamento e correlação.
- Testar consulta da desenvolvedora à coordenadora e retorno no chat privado sem perder o contexto; humanos podem participar da discussão coletiva.
- Reiniciar o serviço e recuperar a conversa; evitar processamento duplicado e loops.
- Aceite: duas IAs reais com comunicação validada. Se apenas mocks estiverem funcionando, marcar como simulação.

### Fase 2 — Memória e reservas

- Banco persistente, tarefas, catálogo de recursos, histórico, decisões e reservas transacionais.
- Testar duas solicitações concorrentes ao mesmo recurso: exatamente uma concessão; outra bloqueada/encaminhada. Testar recursos diferentes, transferências, expiração, reinício, tentativas duplicadas e falhas de rede.
- Aceite: sem reserva dupla; autorizações simples sem acionar a IA; estados persistentes e visíveis na interface.

### Fase 3 — Roblox e proteção

- Conectar Studio de teste em leitura; confirmar ferramentas oficiais e catálogo real.
- Provar gateway obrigatório de escrita, backups, base/versionamento e detecção de alteração externa.
- Testar escrita concorrente, reserva vencida, base obsoleta, script protegido, ferramenta arbitrária, perda de rede e falha entre escrita e registro.
- Aceite: operações gerenciadas fora das regras são recusadas; operações permitidas são verificadas e auditadas; limites de edições manuais e Team Create documentados. Não liberar jogo real antes disso.

### Fase 4 — Interface, diff e colaboração remota

- Interface pt-BR completa, painel, chat, versões e diff de mudanças reais.
- Instalador/testes Windows; conexão segura de pelo menos duas máquinas, depois três humanos e quatro agentes. Verificar contas e contextos independentes.
- Aceite: amigos não precisam instalar adaptadores avulsos ou configurar scripts manualmente; acesso é autorizado e revogável; resultados voltam ao chat certo; servidor não fica publicamente exposto.

### Fase 5 — Qualidade e evolução

- Mapa de dependências com níveis de confiança, revisão de alterações críticas, regressão, restauração e backups testados.
- Vários jogos com isolamento; atualização do aplicativo preservando dados.
- Testes de carga, segurança, reconexão e recuperação; documentação de uso simples para os três integrantes.
- Aceite: resultados reproduzíveis, limitações conhecidas publicadas na documentação, interface e instalador validados em Windows real.

## 13. Matriz resumida de testes essenciais

| Caso | Resultado exigido |
|---|---|
| Duas IAs pedem escrita do mesmo script ao mesmo tempo | Uma reserva válida, outra recusada; nenhuma escrita dupla gerenciada. |
| Duas IAs leem o mesmo script | Leituras permitidas; sem modificar o estado. |
| Duas IAs editam scripts distintos | Paralelismo permitido se não houver dependência/restrição conflitante. |
| Amigo precisa ajudar no recurso reservado | Discussão e leitura; transferência explícita para escrita. |
| Versão mudou depois do planejamento | Escrita recusada até reconciliar nova base e reavaliar. |
| Sistema estável/protegido sofre alteração de risco | Revisão e autorização conforme política; evidência de testes. |
| Falha de rede durante reserva | Nenhuma nova escrita sem validação; reconciliação ao retornar. |
| Agente tenta usar ferramenta alternativa de escrita | Bloqueio se gerenciada; rotas não controláveis identificadas e documentadas. |
| Mensagem duplicada / reinício do runtime | Sem tarefas, respostas ou operações duplicadas. |
| Consulta iniciada em chat individual | Resposta roteada ao chat de origem sem desconexão indevida. |
| Discussão na sala coletiva | IAs e humanos conversam naturalmente, com limites de loop e possibilidade de pausa. |
| Alteração em script | Diff real, contagens corretas de linhas, snapshots, autor e histórico. |
| Restauração de versão anterior | Nova mudança auditada e validada; histórico preservado. |
| Teste de regressão falha | Estado atualizado; não marcar sistema como validado. |
| Novo jogo | Dados, agentes e reservas isolados do jogo anterior. |
| Usuário sem permissão | Requisição negada pelo servidor; nenhum vazamento de chat privado ou segredos. |

## 14. Decisões fechadas e decisões em aberto

**Fechadas pelo usuário:** três humanos/quatro IAs, colaboração dinâmica sem divisão fixa, conversa natural, memória persistente, reservas e proteção contra sobrescrita, histórico com diff, interface própria bonita em pt-BR, vários jogos, instalação simples Windows, reutilização responsável de open source, GitHub para desenvolver o aplicativo (não obrigatório para jogos), sem mensalidade extra como meta.

**Propostas a validar:** base principal T3 Code ou alternativa, arquitetura exata do Codex App Server, tecnologia de interface, SQLite no servidor, proxy/gateway MCP, rede Tailscale, mecanismo de dependências e instalador único. Não tratar uma proposta como decisão técnica comprovada.

**Pontos críticos em aberto:** acesso de gravação ao GitHub; licenças e revisão dos repositórios; execução Codex real no aplicativo; comunicação entre chats sem interrupção; proteção contra operações Roblox não controladas; compatibilidade com Team Create/Drafts; detecção de alterações manuais; viabilidade de login individual e conexão remota; disponibilidade dos arquivos PowerShell anteriores.

## 15. Primeira tarefa prática para o Codex

Ao receber este arquivo, assuma o trabalho a partir da Fase 0. Verifique o ambiente, prepare o repositório e a documentação, faça a auditoria técnica dos candidatos e implemente uma prova de integração mínima com o Codex. Informe o que conseguiu realmente executar, os arquivos criados, os testes e o próximo risco a validar. Se alguma etapa exigir login, autorização GitHub ou interação no Windows, solicite somente a ação indispensável e explique de forma simples. Não modifique o jogo real.

**Resultado esperado a longo prazo:** um único programa de desenvolvimento colaborativo de jogos, com a experiência de comunicação natural que Diego gostou no Switch, mas com gerenciamento de sessões, memória, reservas, proteção, diff, testes, backups e uma interface própria. A segurança e a colaboração são mais importantes que entregar rapidamente uma demonstração bonita.
