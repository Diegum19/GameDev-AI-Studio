# Edição protegida — 0.11

A versão atual amplia classes/propriedades, movimentação, recuperação de propriedades, grafo de dependências e tratamento humano de comprovantes perdidos. Consulte [o fluxo e os limites atuais](RECOVERY_ADVANCED_011.md). Os detalhes abaixo documentam a fundação 0.10; quando houver diferença, prevalece o protocolo 0.11.

# Fundação 0.10

## Fluxo no aplicativo

Em **Roblox e alterações**, use Conexão e reservas, Código, Objetos, Revisões e Testes. A desenvolvedora consulta a coordenadora automaticamente antes da tarefa e de cada retomada. A coordenadora e o apoio podem consultar código/objetos; só a desenvolvedora principal prepara propostas. Aplicar e reconciliar são ações da superfície humana.

Scripts existentes: Script, LocalScript e ModuleScript. Objetos: Folder, Model, Part, valores String/Bool/Int/Number, scripts, ScreenGui, Frame e TextLabel, com propriedades tipadas limitadas. Planos criam até 100 nós, fora do DataModel, antes de anexar. Scripts novos de servidor/cliente começam desativados. Não há exclusão nem substituição automática de modelos existentes; classes/propriedades fora da lista são recusadas.

Criação recusa nome existente no destino. Renomear recusa colisão com irmão e mudanças estruturais em caminhos protegidos exigem revisão humana separada da proteção. Alterar propriedades confere o snapshot inteiro, inclusive filhos, fonte e identidade. Operações estruturais reservam o DataModel contra escritas gerenciadas de scripts; no planejamento da equipe, a reserva `@structure` exclui outras etapas. CAS/reservas do aplicativo não controlam plugins externos.

## Identidade ao reabrir

Novos objetos recebem UUID e namespace do projeto. Para um script existente, prepare o cadastro de identidade na aba Objetos e aprove a alteração. Ao reabrir o arquivo em outra sessão, selecione o script em Objetos e use **Confirmar identidade nesta sessão**. É uma associação humana, não uma promessa de identidade imutável do motor.

Somente identidade única, do mesmo namespace e classe, pode associar histórico anterior. Clones, outro jogo, alteração de atributo ou análise incompleta bloqueiam. Reservas incertas e proteções dos aliases anteriores acompanham a associação. Uma restauração usa fonte atual, nova proposta, revisão e CAS; não sobrescreve por caminho antigo.

Prova nativa: arquivo binário salvo e reaberto em outro DataModel preservou UUID/namespace. Histórico ficou ausente antes da confirmação e voltou após o vínculo. Uma fonte antiga foi restaurada por nova operação auditada. Não é validação de Team Create ou de réplica remota.

## Dependências e contratos

Inclui apenas o analisador `luau-ast.exe` oficial 0.749, verificado por SHA-256. Analisa sintaxe, declarações/aliases, caminhos de `require`, campos retornados e usos de membros. Comentários não satisfazem contratos quando o AST está disponível. A interface distingue análise estática e ocorrências textuais. Criação de script exige analisador disponível; binário alterado bloqueia.

Limites: até 50 scripts na busca de dependentes, fontes de 128 KiB, caminhos literais e aliases resolvíveis. Reflexão, fluxo condicional, `require` dinâmico/externo e efeitos em execução continuam sujeitos a revisão e testes. Não é análise semântica completa nem garantia de compatibilidade.

## Resultado incerto

Antes de despachar, o journal durável registra operação, geração e token aleatório. O template nativo guarda um comprovante de término na VM do Studio, com sessão, alvo e resultado. Reconciliar consulta esse comprovante; nunca reenvia a alteração. Recibo incompatível, adulterado, incompleto, ainda em execução ou de outra sessão conserva o bloqueio.

Para criação, o comprovante contém a árvore completa; para código, a fonte confirmada. Receber `applied`/`rejected` válido confirma o término e grava versões uma única vez. Recibos são limitados aos 128 últimos despachos por VM; fechar o Studio ou perder a VM pode eliminá-los. Um resultado parcial ou antigo sem prova continua bloqueado. Uma leitura igual ao texto anterior/proposto não basta.

Prova nativa passou para os três tipos de script e para uma árvore de objetos, inclusive perda de resposta injetada depois da execução real. Injeção de perda não representa uma falha física de rede com PCs independentes.

## Fontes

- [ScriptEditorService](https://create.roblox.com/docs/reference/engine/classes/ScriptEditorService)
- [Luau 0.749](https://github.com/luau-lang/luau/releases/tag/0.749)
- [Validação Team Create](TEAM_CREATE_VALIDATION.md)

Reprodução: `pnpm test`, `node scripts/prove-advanced-roblox.mjs --studio=ID-LOCAL-DESCARTAVEL` e `node scripts/prove-identity-roundtrip.mjs --studio=ID-REABERTO`. A primeira prova cria fixtures e salva somente o arquivo de laboratório conhecido; não executar no jogo real. Evidências ficam em `.local`, fora do Git.
