# Integração Roblox — 07/12/2026

## Equipe 0.4

As quatro IAs acessam a referência da central: desenvolvedoras têm catálogo/leitura/proposta; coordenadora e apoio só catálogo/leitura. Só a interface humana da central aplica em ModuleScript local não publicado. Não há escrita nos Studios dos amigos. Consulta, leitura por tarefa/autora, shareId e boot/geração precedem o gateway existente.

Prova com três executores em processos separados e quatro papéis Codex reais: todos leram a fixture no Studio real; três propostas preservaram a mesma base, duas ajudas voltaram às colegas e nenhuma fonte mudou antes da aprovação representada pelo harness. Uma aplicação passou; as duas antigas foram recusadas por base obsoleta. A fixture foi restaurada por nova operação auditada e removida com identidade, atributo e fonte conferidos. A Baseplate voltou a zero scripts.

52 testes convencionais e a interface Electron passaram. Na interface, IA/Studio foram simulados; na prova acima, Codex/Studio foram reais, com PCs/aprovação humana representados pelo teste. [Detalhes](TEAM_ROBLOX.md). As seções seguintes registram provas originais 0.2; CAS/journal continuam em uso.

## Resultado real

O Studio local Place1, em modo Edit e não publicado, foi utilizado como teste. O aplicativo conectou diretamente ao MCP oficial. Criamos somente a fixture ServerScriptService.GameDevGatewayTest (ModuleScript); ela não é executada pelo gateway e sua fonte original foi restaurada ao final da prova.

Passaram no Studio real:

1. Catálogo e leitura da fonte completa pelo aplicativo.
2. Escrita via gateway com reserva, snapshot anterior durável e verificação posterior.
3. Recusa de proposta obsoleta depois de outra edição.
4. Recusa de corrida induzida entre conferência inicial e callback nativo: a edição externa foi preservada.
5. Restauração por nova operação auditada; seis versões registradas na prova.

Com Codex real: a própria desenvolvedora formulou uma consulta à coordenadora, recebeu a orientação, pediu um contraponto adicional por team_consult, leu o script e criou proposta pelo MCP restrito. A fonte do Studio não mudou antes da revisão humana. O inventário mostrou somente quatro ferramentas de gateway para a desenvolvedora; a coordenadora tem duas ferramentas de leitura. A discussão adicional foi validada no fluxo real, além da consulta inicial obrigatória.

Inicialmente o Codex exigiu aprovação até para leitura. A configuração passou a autorizar somente os nomes limitados do gateway, com allowlist e inventário verificado. Nenhuma permissão global do usuário foi modificada. Agente não recebe ferramenta de aplicar.

## Testes convencionais

23 testes aprovados: concorrência, pai/filho no núcleo, fencing, expiração, transferência, versão obsoleta, corrida simulada, snapshots, idempotência, timeout/incerteza persistente, ferramentas arbitrárias negadas, separação de capacidades HTTP, diff, consulta automática obrigatória, falha da coordenadora, limite de ciclos e chat privado independente.

## Base da implementação

- [UpdateSourceAsync](https://create.roblox.com/docs/reference/engine/classes/ScriptEditorService.md): o editor pode repetir a tentativa; retorno nil cancela e o callback não pode ceder execução. A comparação de fonte é repetida dentro de cada callback.
- [MCP oficial](https://create.roblox.com/docs/studio/mcp): stdio entre cliente e proxy. O aplicativo chama esse transporte somente pelo backend.
- [Instance](https://create.roblox.com/docs/reference/engine/classes/Instance.md): UniqueId tem restrições. A tentativa no ambiente foi negada; GetDebugId funcionou e é usado como identidade somente de sessão.

## Resultado incerto

Se a conexão cair após envio, a fonte pode mudar sem confirmação. O journal fica applying/uncertain e impede outra reserva. Inspecionar informa fonte anterior/posterior/divergente, mas mantém bloqueio: uma leitura não prova que o comando remoto terminou. Recuperação definitiva e identidade persistente ainda exigem evolução. Nova sessão do Studio tem nova identidade e exige seleção/leitura/proposta novas.

## Limites

A prova é local, em ModuleScript existente. Não valida três computadores, Team Create, objetos, propriedades, publicação, scripts que se executam automaticamente, dependências dinâmicas nem todos os clientes externos. Publicados continuam somente leitura. A interface exige revisão humana para aplicar código; a comunicação entre IAs é automática e não depende dessa revisão.
