# Recuperação e edição — 0.11

## Captura autenticada

Em **Backups e versões**, a captura pelo Studio usa o login e as permissões do MCP oficial, sem copiar tokens ou pedir chave por padrão. Confirme o universo e habilite pessoalmente o acesso do Studio às APIs nas configurações do jogo. A captura só lê dados.

DataStores padrão são enumerados e lidos com `DataStoreOptions.AllScopes`, preservando a chave `escopo/chave`, valor JSON, versão, metadados e IDs de usuários retornados. Ordered DataStores precisam ser informados como `nome/escopo`; não há descoberta universal de seus nomes. A captura guarda arquivos por DataStore e um relatório de cobertura com falhas e limites explícitos. Uma captura interrompida conserva os arquivos prontos e marca a parte incompleta.

Limites: cinco minutos por captura, 100 DataStores padrão, 20 ordered explícitos, 200 páginas por enumeração, 5.000 entradas totais, 64 MiB por arquivo e 192 MiB de valores. O portátil continua limitado a 256 MiB, incluindo codificação e descompressão; lotes muito grandes precisam ser exportados separadamente. Dados podem mudar durante a leitura: o manifesto informa que não é snapshot atômico. Não inclui MemoryStore, versões apagadas nem outros universos. Recuperar baixa cópias conferidas; não há escrita automática sobre dados de jogadores em produção.

Validação real: o laboratório privado autorizou enumeração e `GetAsync` somente leitura. Não havia DataStores nem valor na chave consultada; isso comprova autenticação real, não uma restauração de jogadores preenchidos. Valores, dois escopos, versões, falhas parciais e portabilidade de manifestos foram conferidos com dados controlados.

## Assets e arquivos externos

O inventário consulta propriedades conhecidas de imagens, sons, meshes, animações, partículas, roupas, céu e pacotes nos serviços do jogo, além de candidatos literais no código. Serviços internos do Studio ficam fora. Em lugar publicado, inclui também o arquivo salvo do próprio lugar. Não captura mudanças ainda não salvas.

**Guardar assets identificados** usa a conexão autenticada do Studio ou uma chave temporária opcional. O endpoint oficial de entrega exige `legacy-asset:manage`, inclusive para GET; a autorização é conferida no Studio selecionado. Nenhum POST/PATCH/DELETE de assets é exposto. A chave não é persistida, incluída em logs, entregue às IAs ou encaminhada à CDN. Downloads só aceitam HTTPS da CDN `rbxcdn.com`, sem redirecionamento. Limites: 200 assets, 64 MiB por asset, 128 MiB e cinco minutos por captura.

Cada arquivo recebe SHA-256, cópia criptografada e vínculo no manifesto. O arquivo salvo do lugar também entra no cofre de lugares se o formato for reconhecido. Uma negativa de acesso, arquivo externo não resolvido, página/limite ou propriedade ilegível deixa a cobertura parcial. A classificação de referências conhecidas não promete todos os arquivos possíveis, dependências internas de pacotes ou conteúdo calculado durante o jogo.

Para arquivos locais, selecione explicitamente uma pasta: até 200 arquivos e 128 MiB por lote. O aplicativo guarda os arquivos e um índice de caminhos relativos; não percorre outras pastas do usuário nem executa arquivos. Exportar o pacote portátil inclui os anexos e manifestos prontos. Recuperar cria cópias, preservando originais.

Prova real: entrega autenticada por OAuth do MCP, download de 70.838 bytes do laboratório, SHA-256 conferido e recuperação do cofre; captura automática pelo aplicativo sem chave digitada e cópia no cofre de lugares. Não foi usada uma chave API real do usuário; essa alternativa tem testes HTTP controlados.

## Edição e recuperação de operações

São 39 classes permitidas, com propriedades tipadas de peças, valores/referências, interfaces, luzes, sons e eventos. Enums têm lista explícita. Referências de instâncias usam IDs da sessão; valores vazios usam `false`. Interfaces usam UDim/UDim2 e offsets inteiros. Cores de peças são normalizadas para RGB de 8 bits na proposta; outras diferenças de precisão só são aceitas quando representam o mesmo float nativo.

Movimentar preserva objeto, identidade, fonte e filhos. Confere o destino completo, recusa ciclos e colisões e analisa referências de instâncias/caminhos antes da revisão. Recursos protegidos continuam exigindo revisão separada da política. **Restaurar propriedades** prepara uma nova proposta a partir de versão do mesmo objeto/sessão; não substitui filhos, scripts ou modelos por inteiro. Para uma recuperação integral, abra uma cópia de um backup do lugar. Exclusão destrutiva e propriedades fora da lista não são liberadas.

O AST resolve constantes concatenadas, tabelas, índices e aliases; o painel mostra o grafo, ciclos e casos dinâmicos não resolvidos. Tabelas passadas a funções desconhecidas perdem a resolução estática. Até 50 scripts e 1 MiB de fontes, com orçamento de tempo. Análise estática não comprova comportamento arbitrário em execução.

Novos despachos registram uma geração e permanecem ativos na VM até a chamada nativa inteira terminar, incluindo `UpdateSourceAsync`. Reconciliar ainda prefere o comprovante nativo. Se ele se perder, **Recuperar pendência sem comprovante** encerra a geração antiga, espera todos os despachos rastreados terminarem e apresenta o estado observado. A confirmação humana repete a barreira e a leitura; qualquer mudança mantém o bloqueio. Cria snapshot auditado com estado `resolved`, sem atribuir uma execução não comprovada e sem reenviar código. Propostas da geração antiga não podem ser aplicadas.

Operações antigas sem esse protocolo e chamadas de outra VM não são liberadas por uma leitura, timeout ou nome de objeto. Continuam bloqueadas; é necessário preservar o arquivo e comprovar o encerramento do ambiente antigo para recuperação assistida. GUIDs duplicados com diferenças de maiúsculas também são recusados. Escrita publicada/Team Create continua bloqueada até validação independente explícita.

## Evidências e reprodução

- Testes convencionais: `pnpm test`; incluem reservas, privacidade, correlação, persistência, recuperação portátil, erros e concorrência.
- Studio real: `pnpm test:recovery:advanced --studio=ID-LOCAL-DESCARTAVEL --published=ID-LAB-PUBLICADO`. A prova usa fixtures com nome/identidade próprios, remove-as ao terminar e só lê o laboratório publicado. Não executa o jogo nem publica.
- Interface: `pnpm test:recovery:advanced:ui`; Electron/DPAPI reais, Studio e dados explicitamente simulados, em 720/1000/1440.

Evidências privadas em `.local/011-native-recovery-advanced.json`, `011-recovery-advanced-ui.json`, `011-tests-final.log` e `011-asset-delivery-real.json`. Não enviar dados, arquivos de jogo ou provas privadas ao Git.

[DataStoreOptions](https://create.roblox.com/docs/reference/engine/classes/DataStoreOptions) · [DataStoreService](https://create.roblox.com/docs/reference/engine/classes/DataStoreService) · [Entrega oficial de assets](https://create.roblox.com/docs/cloud/reference/features/assets) · [Limites do produto](READINESS.md).
