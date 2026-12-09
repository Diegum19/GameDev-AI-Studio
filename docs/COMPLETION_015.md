# Edição e recuperação — 0.15

Atualização de 08/12/2026, autorizada por Diego. Distribuição/publicação, assinatura, uso prolongado e testes com amigos continuam com Diego. Gemini pelo Antigravity é o caminho escolhido; a API Gemini permanece uma alternativa opcional sem chave real fornecida.

## Construção e Drafts

As desenvolvedoras consultam automaticamente a única coordenadora, que também revisa cada operação exata antes da aplicação pelo executor central autorizado. Coordenadora e apoio não recebem ferramentas de escrita, shell ou Luau livre. Publicação para jogadores continua separada.

Scripts abertos usam `ScriptEditorService:UpdateSourceAsync` com comparação do editor e de `Source`. Propostas antigas tentam mesclagem de três vias: preservam mudanças independentes e recusam conflitos, sem escolher automaticamente um lado. Rascunhos locais têm recuperação/mesclagem na interface, revisão otimista e armazenamento protegido.

O MCP deste Studio **não pode confirmar commits de Drafts**: a execução real de `DraftsService:GetDrafts` retornou falta da capacidade `RobloxScript`; o catálogo oficial marca os métodos como `RobloxScriptSecurity`. Não se contorna essa restrição. Edição que permaneça apenas no editor fica pendente, conserva a reserva e exige commit/sincronização no Studio. A conferência só conclui quando editor e fonte compartilhada correspondem à operação. Drafts de colaboradores independentes ainda dependem do teste com os amigos.

Referências: [ScriptEditorService](https://create.roblox.com/docs/reference/engine/classes/ScriptEditorService), [DraftsService](https://create.roblox.com/docs/reference/engine/classes/DraftsService).

## Catálogo, dependências e comprovantes

O catálogo deriva do API dump oficial da versão instalada: **349 classes públicas, 336 criáveis e 3.957 entradas de propriedades herdadas**, com tipos e enums consultáveis pela IA e pela interface. Inclui CFrame, sequências, Font, PhysicalProperties, efeitos e referências tipadas. Isso não significa teste nativo de todas as propriedades. Propriedades internas, somente leitura, recusadas pela engine ou sem serialização segura continuam excluídas. Source usa o gateway de scripts; Parent usa movimentação protegida. MeshId restrito de MeshPart, voxels de Terrain e importação arbitrária de conteúdo não fazem parte do setter genérico. Propriedade sem leitura comparável é recusada.

Além da AST anterior, interpretação abstrata limitada acompanha loaders locais, aliases de require, tabelas, nomes calculados, exports importados e observações de tags/ValueBase. Nenhum código do jogo/módulo externo é executado. Observações são temporárias; chamadas desconhecidas, reflexão, condições e loops mantêm indicação de análise parcial. Não há prova semântica universal do código dinâmico.

Escritas de fontes geram marcador persistente assinado com HMAC, vinculado ao projeto, operação, geração, hashes, lugar e classe. Uma busca somente leitura pode comprovar término após perder resposta/recibo transitório. Prova ausente, adulterada, duplicada ou de outro lugar mantém incerteza, sem reenvio. Prova histórica não autoriza substituir uma edição posterior. Operações estruturais/legadas sem prova persistente continuam dependendo do recibo nativo ou da revisão humana elegível. Alterações parciais conservam bloqueio; não se promete transação universal da engine.

## Recuperação de jogadores

Em **Backups e versões**, capture DataStores pelo Studio e escolha **Revisar recuperação de valores** no arquivo exportado. Selecione de 1 a 100 chaves, compare antes/depois e digite o universo. O aplicativo guarda uma cópia anterior e usa `UpdateAsync`, conferindo versão, valor, metadados e userIds dentro do callback. Mudança após a revisão cancela aquela escrita. Não apaga chaves ausentes nem altera outras chaves.

Comprovante nos metadados permite conferir perda de resposta sem reenviar. Lote interrompido exige nova revisão. Recuperação é somente humana, com universo correto, acesso às APIs e permissão de atualização. Acesso e escrita reais foram conferidos exclusivamente com chave sintética em namespace novo do laboratório descartável, sem dados reais de jogadores.

Só capturas padrão `GameDev-DataStore-Engine-v1` com valores são restauráveis. Ordered DataStores/exportações arbitrárias não oferecem esse contrato e não são convertidos em escrita insegura. Capturas são incrementais, sem fotografia atômica do universo ativo. [Contrato oficial de UpdateAsync](https://create.roblox.com/docs/reference/engine/classes/GlobalDataStore#UpdateAsync).

## Assets, pastas e portabilidade

A captura autenticada percorre referências internas até cinco níveis, com deduplicação e limites. Modelos binários têm blocos LZ4/ZSTD inspecionados de forma limitada; XML é dado inerte, sem executar scripts/entidades. Expressões estáticas calculadas também alimentam o inventário. Assets privados, falhas e limites ficam no relatório; formatos opacos são preservados sem alegar conhecer todas as dependências.

**Vincular pasta · backup automático** acompanha alterações enquanto o aplicativo está aberto: até 200 arquivos, 2.000 entradas, 64 MiB por arquivo e 128 MiB por captura. Exclui credenciais/links, confere arquivos durante a leitura e mantém versões de arquivos removidos. Recuperação verifica hashes e cria nova subpasta sem sobrescrever arquivos. Captura de vários arquivos abertos não é atômica.

Pacote portátil inclui anexos/índices, mas desativa caminhos absolutos e monitoramento. No outro PC, vincule novamente as pastas. Dados, credenciais e conversas continuam isolados por jogo/superfície.

## Evidências

- Studio publicado descartável: seis verificações reais de tipos, documento aberto, CAS, mesclagem, resposta perdida e reinício do gateway com perda do recibo transitório. Fixture própria removida. Não foi reinício físico da VM do Studio.
- DataStore autenticado: seis verificações reais de namespace novo, valores, versão obsoleta, metadados e cópia anterior; nenhuma chave de jogador real.
- Codex/Gemini pelo Antigravity: contas reais, consulta obrigatória, troca na mesma conversa, chat privado e persistência ao reabrir.
- Testes automatizados: reservas, privacidade, correlação, persistência, Draft pendente, prova falsa/duplicada, DataModel diferente, portabilidade, caminhos maliciosos e recuperação sem sobrescrita.
- Prova Electron: HTTP/DPAPI e pastas reais; Studio/DataStore explicitamente simulados para exercitar a interface.

Relatórios privados em `.local/015-*`. Código, instalador e versão do jogo não foram publicados. Restrições da engine e testes com participantes independentes permanecem explícitos.
