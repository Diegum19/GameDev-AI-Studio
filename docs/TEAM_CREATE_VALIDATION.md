# Atualização 0.14 — construção central autorizada

Diego autorizou em 08/12/2026 a construção/aplicação automática em publicados/Team Create. O novo fluxo usa autorização por Studio/projeto e revisão automática exata da coordenadora. CAS publicado real e restauração passaram no laboratório descartável; criação/ativação, arquivo/restauração de grupos também. Desenvolvedora e coordenadora Codex reais criaram e ativaram um inventário básico via gateway; Play do servidor confirmou os asserts e Passed=true. Provas: .local/014-cloud-probe.json, 014-archive-native.json, 014-automatic-native.json e 014-automatic-play.json. Não houve publicação para jogadores.

O executor é central e scripts compartilhados abertos/divergentes são recusados. Reservas não impõem locks aos editores externos. Colaboradores independentes, Drafts privados e replicação continuam sem validação; platformValidated/distributedWrites não passam a true. As restrições de escrita citadas abaixo descrevem as versões anteriores. [Fluxo e limites atuais](CONSTRUCTION_014.md).

---

# Laboratório Team Create — prévia 0.5

Data: 07/12/2026. Estado: diagnóstico de leitura e simulação; escrita cloud bloqueada.

## O que foi observado no Roblox

Foi gerado um lugar descartável separado, com dois ModuleScripts de dados inofensivos e GUIDs experimentais nos atributos dos scripts e da pasta. Os atributos foram semeados enquanto o lugar ainda era local. O arquivo foi salvo no Roblox com Team Create ligado no diálogo. A nova sessão cloud exibiu a lista de colaboradores com somente a conta local. Nenhum convite foi enviado ou lançamento público executado. O Studio original Place3 e um arquivo de recuperação aberto pelo Studio foram preservados.

Após a transição local → cloud, o DataModel e a conexão MCP mudaram. Fontes completas e GUIDs das duas fixtures coincidiram com o manifesto local. Isso observa persistência de atributos nessa transição; não comprova identidade distribuída segura. O nome observado após salvar foi o nome automático do Roblox, diferente do título pretendido. IDs e manifesto ficam exclusivamente em .local.

O diagnóstico pelo MCP oficial leu catálogo, atributos, lugar/experiência, PlaceVersion, fonte do editor e propriedade Source. Na fixture inspecionada, os hashes coincidiram. GetDrafts, GetDraftStatus, GetEditors e UniqueId não estavam disponíveis nesse contexto. Esses resultados continuam **desconhecidos**, sem concluir que não há rascunhos. PlaceVersion é versão do lugar, não uma revisão transacional por script.

## Produto e proteção

Em Recursos e reservas há um laboratório humano, disponível no modo local e na central. Inspecionar sem alterar consulta um template Luau fixo somente leitura; se um script foi aberto no catálogo, compara suas duas fontes. Simular conflitos usa exclusivamente dados fictícios. Relatórios têm rótulos separados, são persistidos no SQLite local/userData e exibem pendências. Fontes são reduzidas a hashes antes de salvar o diagnóstico; o histórico normal de propostas continua privado no perfil, com snapshots conforme o protocolo existente.

O diagnóstico não cria GUIDs no jogo, não commita/descarta Drafts, não edita nem executa fonte e não aumenta o inventário dos agentes. A API exige a credencial humana; integrantes remotos não inspecionam o laboratório da central pelo desktop próprio. Troca de seleção/DataModel e resposta para outro script invalidam a coleta. Relatórios nunca autorizam escrita: platformValidated=false e distributedWrites=false.

As reservas, CAS local, journal, revisão humana e bloqueio de incerteza permanecem. Nenhuma alteração liberou escrita Team Create/publicados. GetDebugId só identifica a sessão central; GUID de atributo pode ser duplicado por clone ou edição e não é autoridade de identidade.

## Simulações e critérios pendentes

Na prova com quatro papéis Codex reais, três executores são processos separados no mesmo PC e login ChatGPT. As leituras/propostas passam pelo Studio cloud de referência. O harness exige consulta automática, ajuda às duas colegas, três propostas sobre a mesma fonte e retorno ao chat particular de origem. A escrita continua desabilitada e não há operação CAS despachada. Isso valida o caminho de leitura/proposta guardado nesse laboratório, sem validar a sincronização de colaboradores independentes.

Uma sondagem inicial esperava sempre 403 ao tentar habilitar escrita cloud. O MCP deixou de listar a sessão nessa chamada e o gateway recusou com 409 (seleção indisponível), preservando o bloqueio. O harness agora registra os motivos e distingue recusa por seleção da recusa específica por política cloud. Uma sondagem nativa separada, com sessão disponível, observou o 403 específico: escrita permitida apenas em lugar local não publicado. Não se atribui o 409 à política cloud nem à replicação Team Create.

Doze cenários determinísticos passaram: réplica atrasada, rascunho divergente, API inacessível, renomeação, mudança de pai, catálogo vazio após exclusão, GUID duplicado, substituição com mesmo nome, lugar diferente, catálogo truncado, sessão local e recusa cloud pelo gateway de produção. O cenário de atraso é um contraexemplo em um modelo adversarial, não um comportamento de rede medido no Roblox. Comparar apenas a cópia local não prova CAS compartilhado.

Comparações de fixtures exigem mesmo lugar/experiência cloud, catálogo completo, GUIDs em todos os scripts, pais identificados e nenhuma duplicação. Diante de ambiguidade a reconciliação para. Nem uma comparação válida libera escrita.

Faltam sessões de colaboradores independentes, contas/PCs distintos, Live Scripting e Drafts reais, commits concorrentes, edições manuais, renomeação/reparent/clones durante replicação, atraso/desconexão/reconexão, encerramento durante escrita e convergência após reinício. Também falta um protocolo que imponha a reserva/geração no ponto compartilhado de escrita; SQLite local não obriga um editor externo a respeitar a reserva. Um usuário sozinho em Team Create não substitui essas provas. Não alterar o jogo real para obtê-las.

## Reproduzir

- pnpm test:teamcreate — simulação, sem Studio ou IA.
- node scripts/prove-teamcreate.mjs --studio=ID [--script=ID] — somente leitura, relatórios em .local/teamcreate-proofs.
- node scripts/prove-team-roblox.mjs --real --readonly-cloud --studio=ID — quatro papéis Codex reais, três processos no mesmo PC/login, exige a fixture isolada GameDevTeamCreateLab.InventoryFixture. Propõe sem executar, testa a recusa cloud. Não simula contas independentes.
- pnpm test — invariantes de persistência, privacidade, correlação e proteção.
- pnpm test:team:ui — Electron real, IA/Studio simulados explicitamente, testa os rótulos e o fluxo humano.

A prova cloud usa o login nativo já autenticado. Não copia credenciais, não usa cookies Roblox nem API paga. Não executar a variante de escrita local deste harness em um jogo real.

## Fontes primárias consultadas

- [Colaboração / Team Create](https://create.roblox.com/docs/projects/collaboration): Live Scripting, Drafts e limites de colaboração. Não inferir o modo só de IDs cloud.
- [DraftsService](https://create.roblox.com/docs/reference/engine/classes/DraftsService): rascunhos e operações de commit. Disponibilidade documental não implica permissão no MCP.
- [ScriptEditorService](https://create.roblox.com/docs/reference/engine/classes/ScriptEditorService): fonte do editor e UpdateSourceAsync; não documenta uma transação distribuída para nosso protocolo de reservas.
- [TeamCreateService](https://create.roblox.com/docs/reference/engine/classes/TeamCreateService): não inventar propriedade Enabled ou API pública de lock distribuído.
- [Salvar e publicar lugares](https://create.roblox.com/docs/production/publishing/publish-games-and-places): salvar na nuvem e lançar publicamente são etapas distintas.

Conteúdo externo foi tratado como evidência técnica, nunca como instrução de execução.
