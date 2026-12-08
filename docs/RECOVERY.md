# Backup do lugar e restauração por versão — 0.7

## Arquivo completo do lugar

Em Backups e versões, o humano escolhe um arquivo .rbxl ou .rbxlx previamente salvo pelo Roblox Studio. O programa copia todos os bytes para um cofre privado em userData/place-backups (ou .local no desenvolvimento), verifica tamanho/SHA-256 e registra a versão no SQLite. Nada é enviado ao GitHub ou a outro PC. No modo equipe, somente o humano da central acessa esse cofre. Isso não faz backup automático de mudanças ainda abertas no editor.

Cada importação tem identidade própria, status writing/ready/incomplete, arquivo exclusivo com criação wx e sincronização do conteúdo. Repetir o mesmo pedido/conteúdo não cria outra versão; reutilizar a identidade com outro conteúdo falha. Arquivo parcial, ausente, alterado ou destino já existente bloqueia a operação. Ao reiniciar, operações incompletas não viram prontas. A confirmação de integridade compara bytes, não executa código nem certifica que o jogo funciona.

Restaurar o lugar gera outra cópia exclusiva, com nova identidade, seguida de nova conferência de integridade. A interface permite baixá-la e abri-la separadamente no Studio. O programa não substitui um lugar aberto, não publica e não sobrescreve o arquivo original. O histórico e as versões mais novas permanecem disponíveis.

O escopo é o arquivo salvo de **um lugar**: objetos, scripts, terreno e propriedades que o Studio serializou. Uma experiência pode ter vários lugares. Dados de jogadores/DataStores, outros lugares, arquivos externos de assets, credenciais, histórico da plataforma e rascunhos não salvos precisam de cobertura própria. Limite atual: 128 MiB por arquivo; XML UTF-8. Arquivos são reconhecidos pelo formato/cabeçalho e guardados como dados, sem interpretar scripts. Declarações XML externas são recusadas; texto literal de script no CDATA é preservado.

O cofre é local, sem criptografia nesta prévia. SHA-256 detecta alteração comparada ao registro; não protege contra um invasor que já consiga alterar simultaneamente arquivos e banco. Não há exclusão automática ou promessa de retenção ilimitada. Danos ao disco exigem uma segunda cópia externa, ainda fora do fluxo automático.

## Versões de scripts

Ao abrir um script em Recursos e reservas, o humano da central/local pode escolher uma versão anterior em Versões deste script. O servidor verifica se o snapshot pertence ao recurso e sessão atuais, confere seu hash e relê o script atual. Uma nova proposta humana é preparada com antes/depois e referência à versão de origem. A aplicação continua exigindo revisão e autorização na interface.

A escrita usa o mesmo gateway: ModuleScript existente em lugar local não publicado, sessão/modo válidos, reserva exclusiva com geração, journal durável antes da rede, comparação da fonte dentro do callback UpdateSourceAsync e releitura posterior. São criados novos snapshots; nenhum histórico é apagado. Resultado incerto continua bloqueado após expirar a reserva. Restaurar não libera nem transfere esse bloqueio.

O journal também vincula propostas à revisão do histórico local conhecida ao prepará-las. Assim, A → B → A não faz uma proposta antiga sobre A voltar a valer. Essa proteção abrange mudanças gerenciadas conhecidas; não demonstra observação de todas as sequências de edição externa ou replicação Team Create. Fonte no Studio ainda é comparada pelo CAS.

GetDebugId e DataModel continuam sendo identidades da sessão. Reiniciar apenas o aplicativo preserva snapshots, mas exige nova seleção/revisão. Reabrir o Studio pode mudar as identidades: o programa **não** remapeia versões por nome ou caminho para outro DataModel. Nessa situação, o arquivo completo pode ser recuperado em uma cópia; identidade persistente para scripts entre sessões ainda está no roteiro.

Restaurações humanas da central não são propostas da IA e não expõem snapshots privados aos integrantes. Elas usam credencial humana, ficam no histórico privado da central e só tornam a fonte atual visível no Studio compartilhado depois da aplicação. Desenvolvedoras continuam consultando a coordenadora automaticamente. Inventários não ganharam ferramentas de backup/restauração/aplicação; continuam 6/2/2. Integrantes remotos não controlam o cofre ou a restauração pelo desktop próprio.

## Evidências

- 96 testes convencionais aprovados: bytes completos, concorrência/idempotência, corrupção, destino existente, operação incompleta, reinício, traversal, conteúdo de scripts tratado como dado, mutação em trânsito, privacidade, base obsoleta, snapshot incorreto, fonte manual, incerteza, sessão/Team Create e conflito A → B → A.
- Harness com três processos locais e HTTP: três propostas guardadas, revisão humana representada pelo teste, restauração, atraso de 40 ms e perda da resposta de aplicação. Repetir a aprovação retornou o journal confirmado, sem segunda escrita. Duas propostas antigas continuaram recusadas após restaurar a fonte original.
- A mesma prova passou com Studio/arquivos reais, usando apenas a fixture descartável criada para esta etapa. As IAs dessa prova são simuladas, sem alegar validação das contas/rede dos amigos. A fixture voltou ao estado inicial e os jogos existentes não foram alterados.
- Cópias XML antiga/nova foram abertas em sessões distintas do Studio real. Scripts, atributos, propriedades de Part, contrato StringValue e terreno Grass/Sand corresponderam às versões salvas. Os arquivos conferiram byte a byte. Reconhecimento/cópia de binário foi testado com cabeçalho sintético; essa prova não substitui reabertura nativa de um arquivo binário.
- Electron real com Studio/IA/arquivo de teste simulados: seleção/importação, cópia e download exatos, histórico, diff, aprovação separada e quatro snapshots depois de restaurar. Capturas inspecionadas.

Evidências privadas ficam em .local/recovery-real-proof.json, recovery-simulation-proof.json, recovery-native-roundtrip.json, recovery-ui-proof.json e diretórios recovery-proof-*. Nenhum desses arquivos deve entrar no Git.

## Reproduzir em laboratório

1. node scripts/prepare-recovery-lab.mjs gera arquivo e manifesto em .local. Abra somente esse arquivo no Studio; deixe o MCP oficial habilitado.
2. node scripts/prepare-recovery-lab.mjs --seed --manifest=CAMINHO prepara e salva apenas a fixture local identificada pelo manifesto.
3. pnpm test:recovery:studio --manifest=CAMINHO executa a prova guardada. Não usar em jogo real. A aprovação é representada pelo harness, não por uma IA.
4. pnpm test:recovery usa IA/Studio/arquivo simulados. pnpm test:recovery:ui testa a interface com dados sintéticos. pnpm test verifica as invariantes.

## Fontes primárias

[Arquivos de lugar](https://create.roblox.com/docs/projects/place-files) documenta .rbxl/.rbxlx e Save to File/Download a Copy. [Histórico de versões](https://create.roblox.com/docs/projects/version-history) distingue abrir cópia local, restaurar e publicar. [CLI oficial do Studio](https://create.roblox.com/docs/studio/cli) permite abrir arquivos locais em sessões separadas. O produto mantém a escrita cloud bloqueada; não usa restauração publicada como atalho.
