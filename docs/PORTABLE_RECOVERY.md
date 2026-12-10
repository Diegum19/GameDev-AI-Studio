# Recuperação portátil — 0.11

A versão atual acrescenta captura autenticada pelo Studio, relatórios por DataStore/escopo, assets com autenticação MCP e pastas selecionadas. Os arquivos/manifestos prontos seguem no pacote portátil. Leia [o procedimento e as evidências atuais](RECOVERY_ADVANCED_011.md); os detalhes abaixo descrevem o formato portátil e a fundação 0.10.

# Formato e fundação 0.10

## Levar o jogo para outro PC

Em **Seus jogos**, escolha uma senha de recuperação com pelo menos 12 caracteres e exporte o pacote `.gdas`. Guarde o arquivo e a senha em locais separados. No outro computador, importe o pacote com a mesma senha. O aplicativo cria outro espaço, com nova chave protegida pelo Windows; não substitui o jogo aberto. Cada pessoa faz seu login nativo do ChatGPT novamente.

Inclui bancos de dados do aplicativo, conversas, correlação, memória/revisões, versões, rascunhos e todos os backups/cópias/anexos prontos existentes neste computador. O histórico da equipe precisa ser exportado na central; um integrante não exporta conversas mantidas somente na central.

Não inclui login do Codex, token de atualização, configurações globais, identidade Tailscale ou arquivos externos não anexados. A central mantém a identidade local, renova seus tokens e revoga integrantes/convites antigos. Reconecte os amigos com novos convites. Tarefas antigas são interrompidas, sessões de modelos são descartadas e escritas que estavam em envio ficam incertas. A permissão de escrita no Studio não é retomada.

## Proteção e integridade

Pacote de dados com scrypt (N=32768, r=8, p=1), sal aleatório, AES-256-GCM e cabeçalho autenticado. Limite de 256 MiB, inclusive após descompressão. Senha não é guardada pelo aplicativo. O pacote não carrega SQL executável: tabelas/colunas são conferidas com schemas criados pelo próprio programa, valores são parametrizados e referências são validadas.

Arquivos aceitos têm caminhos internos fixos, integridade e existência conferidas. Rascunhos/cofres são decifrados na origem e cifrados com a chave nova do destino. Falha de importação não registra um jogo incompleto nem altera o anterior; uma pasta não registrada pode permanecer para diagnóstico.

Provas: troca entre protetores Windows sintéticos distintos, senha incorreta, adulteração, traversal, tabela desconhecida e bloqueio incerto. Electron/DPAPI reais passaram em duas raízes e chaves no mesmo usuário Windows, incluindo reabertura e arquivo binário nativo byte a byte. Isso não comprova dois usuários Windows físicos independentes.

## Arquivos externos e jogadores

Em **Backups e versões**, anexe assets/arquivos exportados ou JSON de jogadores (até 64 MiB por arquivo). O cofre conserva cópias criptografadas, imutáveis por identificador, com SHA-256. Baixar recupera uma cópia conferida; não executa nem publica o conteúdo.

A exportação Open Cloud é opcional e somente leitura: universo, DataStore, escopo e chave temporária de leitura. A chave não é persistida nem oferecida às IAs. São usados endpoints GET fixos de `apis.roblox.com`, sem seguir redirecionamentos. Paginação cíclica, identidades inesperadas, falha de permissão ou limites excedidos recusam o backup; não marcam conteúdo parcial como completo.

Cada captura abrange um DataStore/escopo no intervalo do manifesto, até 5.000 entradas, 100 páginas, 64 MiB e cinco minutos. Não é snapshot atômico, não cobre ordered data stores/outros escopos automaticamente e não restaura dados de jogadores em produção. A enumeração foi testada com respostas controladas; falta validar com uma chave real do jogo. MCP OAuth do Studio não é tratado como chave de DataStore.

[Documentação oficial Open Cloud Data Stores](https://create.roblox.com/docs/cloud/guides/data-stores) · [Endpoints de armazenamento](https://create.roblox.com/docs/cloud/reference/features/storage).

Reprodução: `node --test test/portable.test.mjs test/attachments.test.mjs` e `pnpm test:portable:windows`. Evidências privadas: `.local/010-portable-windows-proof.json` e arquivos de teste da recuperação.
