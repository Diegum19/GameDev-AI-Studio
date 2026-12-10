# Construção automática no Studio — 0.14

Diego autorizou em 08/12/2026 as desenvolvedoras a construir, alterar e aplicar no projeto em desenvolvimento, inclusive publicado/Team Create. A equipe humana dá ideias, acompanha e testa com Play; solicita correções ou remoção pelo mesmo chat. Esta decisão substitui o requisito anterior de aprovação humana de cada aplicação. Publicação de versão para jogadores continua separada.

## Começar

1. Abra o jogo no Roblox Studio da central, com MCP oficial habilitado, em modo de edição.
2. Abra o espaço correto em **Seus jogos**. Em **Recursos e reservas → Conexão**, busque e selecione esse Studio. A associação a outro lugar publicado é recusada.
3. Marque **Autorizar alterações no projeto publicado / Team Create selecionado** e use **Permitir construção neste Studio**. É a autorização do projeto, não um botão para consultar a coordenadora. A consulta é sempre automática.
4. Peça à desenvolvedora uma etapa concreta. A única coordenadora organiza as reservas e revisa cada alteração exata. O aplicativo aplica, confere o resultado e guarda versões. A sala coletiva mostra as revisões. Os três PCs usam esse executor central, inclusive quando só uma ou duas desenvolvedoras estão disponíveis.
5. Use Play no Studio para avaliar funcionamento e aparência. Peça ajustes pelo chat. **Parar novas alterações** interrompe próximas aplicações; uma chamada já enviada é conferida e não é repetida.

Sem autorização de construção, propostas continuam disponíveis para revisão humana. Ao reiniciar, a seleção do Studio não é reaproveitada; exige nova autorização da sessão. Importar pacote portátil desativa a construção. Agentes não recebem autorização administrativa, tokens nativos, shell, Luau avulso ou ferramenta de publicação.

## Escrita e recuperação

Cada mudança fica ligada ao autor, tarefa, reserva, hashes anterior/posterior e revisão estruturada da coordenadora. A aprovação confirma o digest dessa operação exata. Mudanças de seleção, autorização, dono, tarefa ou versão invalidam a aplicação. A fila central serializa revisão/envio. Há limite de 64 alterações por etapa.

Novos Script/LocalScript começam desativados; outra alteração revisada permite ativação. O catálogo documenta o formato dos planos e as classes/propriedades permitidas. Código Luau passa pela análise disponível. Recursos protegidos e contratos removidos continuam exigindo revisão humana separada.

Remover usa `archive`: compara o grupo completo, desativa scripts e move a árvore para uma pasta própria em ServerStorage. `restore-archive` exige o identificador da remoção, mesma sessão, árvore arquivada intacta e destino original sem colisão. Fonte, filhos, propriedades e estado anterior de ativação são conferidos. O aplicativo não destrói o objeto para atender uma remoção comum. Grupos têm limite de 100 objetos e classes cobertas; a IA pode dividir etapas coerentes. Depois de trocar a VM, a recuperação usa backups/identidade e revisão, sem adivinhar IDs.

Falha anterior ao envio cancela a proposta automática, permitindo preparar uma correção. Se o humano desligar o modo durante a revisão, a proposta fica para revisão humana. Resultado incerto mantém bloqueio; não há repetição automática. Comprovante nativo permite reconciliação. Sem comprovante, a recuperação humana encerra a geração, comprova o término de despachos e registra apenas o estado observado, sem atribuir execução. No publicado a autorização nativa é renovada após a barreira.

## Limites reais

- Um Studio da central escreve; as IAs remotas enviam pedidos guardados. SQLite/reservas não bloqueiam o editor de um colaborador externo. As pessoas devem respeitar o recurso reservado. Não se promete uma transação distribuída do Team Create.
- Scripts compartilhados abertos na central ou com fonte do editor diferente de Source são recusados. Feche/resolva o script ou Draft antes da etapa. O aplicativo não commita nem descarta Drafts particulares automaticamente. A ausência de API de Drafts não prova ausência de rascunhos externos.
- Alterações múltiplas são incrementais, com snapshots por operação; não constituem uma transação atômica de um sistema inteiro. Antes de uma etapa grande, guarde também uma cópia integral em Backups e versões.
- Edição fica nas classes/propriedades tipadas. Código dinâmico e comportamento visual precisam de Play. Um retorno `committed` confirma a alteração do Studio, não o funcionamento universal do jogo.
- Team Create com contas/PCs independentes, Drafts concorrentes e falhas de replicação continuam sem validação por amigos. Simulações não substituem essa evidência. Publicado aqui significa edição no Studio de um lugar salvo no Roblox; não publicação automática para jogadores.

Referências: [ScriptEditorService](https://create.roblox.com/docs/reference/engine/classes/ScriptEditorService), [colaboração/Drafts](https://create.roblox.com/docs/projects/collaboration).

## Evidência desta versão

207 testes automatizados e 12 verificações da interface Electron/DPAPI passaram. No laboratório publicado descartável, a desenvolvedora e a coordenadora reais criaram/ativaram um inventário básico; Play confirmou os testes de isolamento, quantidades e saldo. O hub também aplicou três alterações com as quatro IAs Codex reais, fila e retomada, preservando e restaurando a fixture. Os PCs foram representados por executores locais da mesma conta; isso não valida replicação entre colaboradores independentes. Resultados e nomes dos arquivos de evidência estão em [STATUS](STATUS.md).
