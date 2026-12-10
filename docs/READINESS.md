# Estado para uso da equipe — 0.17

O programa reúne uma coordenadora compartilhada, 1/2/3 desenvolvedoras, consulta/revisão automáticas, construção central autorizada, reservas, chats privados, memória, versões, recuperação portátil e seleção de provedor/modelo/esforço. [Uso, provas e limites](COMPLETION_015.md).

| Frente | Entrega | Limite real |
| --- | --- | --- |
| Edição | Catálogo tipado de 349 classes, scripts abertos com CAS e mesclagem | Propriedades restritas pela engine continuam excluídas. Catálogo não é teste nativo de cada propriedade. |
| Terrain | Pincéis por região, água/slots, cópias anteriores, restauração e marcador assinado; prova no Studio com Codex e Gemini reais | Grade de 4 studs; 32768 voxels por etapa; paleta global não é alterada. |
| Drafts | Espera sem falhar a tarefa, observação automática das duas fontes e retomada com nova consulta/leitura | Commit/conflitos continuam no Studio por limitação RobloxScriptSecurity; reinício/revogação/nova autorização exigem uma nova tarefa quando o contexto original foi encerrado. [Guia](TERRAIN_DRAFTS_017.md). |
| Dependências | AST, loaders, imports, nomes calculados, tags/ValueBase observados | Análise parcial permanece visível; código dinâmico arbitrário exige teste. |
| Incerteza | Recibos nativos, marcador assinado para fontes, metadados de DataStore | Sem prova válida conserva bloqueio; nunca reenvia silenciosamente. |
| Recuperação | DataStores padrão por versão, cópia anterior, confirmação humana; teste autenticado sintético | Ordered DataStores sem contrato equivalente não são restaurados. Captura do universo ativo não é atômica. |
| Arquivos | Assets com inspeção recursiva, pastas acompanhadas e cópia restaurada sem sobrescrever | Arquivos inacessíveis/opacos e dependências desconhecidas ficam no relatório; monitoramento exige aplicativo aberto. |
| Provedores | Codex e Gemini/Antigravity com contas reais, continuidade da conversa | API Gemini opcional sem chave real fornecida. Modelos/esforços/cotas dependem da conta. |
| GitHub/web | Branch privada, commits protegidos, coordenação automática, base HTML5, prévia e ZIP; provedores reais exercitaram fixture REST simulada | Conectar token próprio no aplicativo e validar REST real no repositório escolhido. Build/SDK/aprovação CrazyGames não são certificados pela prévia. [Guia](GITHUB_CRAZYGAMES_016.md). |
| Equipe/distribuição | Invariantes automatizados e instalador local | Amigos/PCs/contas independentes, publicação e uso prolongado com Diego; assinatura adiada sem certificado. |

Publicação do aplicativo e versão para jogadores são separadas da construção no Studio. Simulações não certificam as validações externas.
