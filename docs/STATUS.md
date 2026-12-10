# Continuidade — prévia 0.18

## Imagens privadas no chat e correção do runtime — 0.18

Diego pediu fotos/prints por arquivo e Ctrl+V, mantendo a privacidade, e mostrou falhas de consultas adicionais entre IAs. Implementados seletor/colagem/arrastar, normalização PNG sem metadados, prévias/remoção/ampliação, envio só com imagem e rascunhos separados por conversa. Pixels são ligados à mensagem/sala/integrante/tarefa no banco protegido, acessíveis por API autenticada e incluídos no portátil. A consulta coletiva não recebe o anexo particular; executores de apoio não recebem pixels de outras conversas. Reenvio alterado é recusado, troca de provedor conserva as referências somente daquela conversa, central antiga é detectada e executor antigo não recebe tarefa visual. [Fluxo, limites e privacidade](CHAT_IMAGES_018.md).

A ausência de codex-code-mode-host.exe na instalação 0.17 foi confirmada no filtro de recursos do instalador: o pacote oficial já continha o arquivo. Corrigidos preparo/distribuição e conferência dos dois executáveis; a cópia ausente no PC de Diego foi acrescentada após validação, sem modificar contas, conversas ou executável principal. Não é um problema de Roblox Studio fechado. Codex do pacote corrigido completou uma consulta adicional real pelo gateway.

Validações locais: suíte completa final com 276 testes passou, incluindo sete testes específicos de imagens e compatibilidade legada; Electron/HTTP/DPAPI com 13 conferências e capturas em 1440/720, conversão JPEG, rascunhos privados, envio, consulta e ampliação. Colagem foi exercitada por evento do renderer gerado pelo teste, preservando a área de transferência do Windows. IA controlada somente nessa prova visual. Codex gpt-6.2-sol e Gemini gemini-4-hydrogen pelo Antigravity reais passaram seis conferências de visão/consulta adicional/troca de provedor/novo anexo, em uma central e executor reais no mesmo PC, sem Studio ou mudanças no jogo. O executável 0.18 empacotado iniciou com DPAPI e conta real em perfil isolado, central/executor online, somente MCP guardado e escrita no Studio desautorizada. Onze arquivos de código do pacote coincidiram com as fontes, e os quatro arquivos de manifesto do runtime foram conferidos, incluindo o helper. API Gemini com chave real e colaboradores independentes continuam fora dessa validação. Provas: .local/018-images-tests.log, 018-all-tests-final.log, 018-chat-images-ui.json, 018-chat-images-native.json, 018-packaged-smoke.json e 018-package-verification.json. Instalador 0.18 gerado (317758087 bytes, SHA-256 c5ccca88922fb1a2ae5f2e2eff8963993a679d1bdc7e6ae9efdda706e6431ead), preparado com SHA256SUMS.txt/LEIA-ME.txt em .local/release-0.18.0, sem publicação. Código 66c5b21. Como o aplicativo estava fechado, a instalação existente foi atualizada silenciosamente com /S: saída 0, versão instalada 0.18.0.0, 25 arquivos do perfil comparados antes/depois sem alteração. A central/Tailscale e os dados foram preservados; o programa não foi aberto ou focado. Arquivos instalados e os dois executáveis foram novamente conferidos. Diego pode reabrir normalmente para usar as imagens. Provas adicionais: .local/018-release-manifest.json, 018-installed.json, 018-profile-before-install.json e 018-installed-verification.json.

## Central de Diego e rede privada — 09/12/2026

Diego autorizou configurar seu PC como central e preparar Tailscale por comandos em segundo plano, sem controlar sua tela. O Tailscale existente foi preservado e autenticado pelo próprio Diego por link oficial; ele também autorizou Serve/HTTPS. Com o aplicativo fechado pelo usuário, o projeto ativo foi configurado como host usando TeamController real, sem simular runtimes, criar tarefas ou acessar o Roblox. Chaves, registros e banco principal do projeto foram conferidos sem alterações; a conexão e o banco da equipe usam a proteção existente do Windows/AES-GCM.

Após Diego reabrir o aplicativo instalado 0.17, conferidos executor online, saúde local e HTTPS 200 com a mesma identidade persistida da central, recusa 401 sem credencial e 403 para origem não autorizada. Serve em segundo plano encaminha somente a porta privada HTTPS 8443 para o hub de equipe em loopback; Funnel não foi ativado e não havia encaminhamento anterior. A configuração de Serve persiste ao fechar o aplicativo, mas a central só responde enquanto o jogo correspondente estiver aberto no programa. O botão de compartilhamento temporário não gerencia esse encaminhamento externo; Verificar HTTPS pode conferi-lo. Não houve alteração de jogo, publicação ou mudanças de contas/modelos. Nenhum PC independente estava conectado: testes com amigos permanecem pendentes.

Detalhes específicos do perfil/endereço e provas sem credenciais ficam somente em .local/central-inspection.json, central-configured.json, central-final-verification.json, tailscale-serve-before-central.json e COMO-USAR-A-CENTRAL.txt. A configuração pertence ao projeto ativo escolhido; não configura automaticamente outros projetos como centrais.

## Release privada publicada — 09/12/2026

Diego delegou o envio da 0.17 por comandos em segundo plano, mantendo o repositório privado e sem controlar sua tela. GitHub CLI oficial 2.106.1 baixado com checksum conferido em .local/tools; login por código autorizado pelo próprio Diego, com configuração em .local/github-release-auth e sem alterar a configuração global do Git. Nenhuma credencial foi enviada ao chat, às IAs do programa ou aos anexos.

Release publicada como prévia: [v0.17.0](https://github.com/Diegum19/GameDev-AI-Studio/releases/tag/v0.17.0). Os três anexos foram conferidos pelos digests SHA-256 do GitHub: GameDev-AI-Studio-Setup-0.17.0.exe (288226084 bytes, dd362c605337b9b45fd23eddef9aff2a4e2cfa47851fc3feef4bc9fbb91a2c68), SHA256SUMS.txt (101 bytes) e LEIA-ME.txt (1172 bytes). Privacidade confirmada antes das mutações e após publicar. A tag aponta para e8a90dab399fc964083f8cc24ecf2000ac4f8394; o código correspondente foi enviado à branch privada codex/advanced-completion, sem force-push, merge ou execução de workflows. O upload usou primeiro rascunho e só publicou após conferir todos os anexos.

Provas locais: .local/017-gh-ready.json, 017-gh-preflight.json, 017-gh-upload-result.json e 017-gh-publish.log. A autenticação do GitHub CLI serve ao envio desta Release; não configura nem valida automaticamente o destino GitHub/web dentro do aplicativo. Assinatura comercial, estabilidade prolongada e testes com amigos permanecem com Diego.

## Terrain pelas IAs e Drafts com retomada automática

Em 09/12/2026 Diego autorizou Terrain e redução de intervenções nos Drafts. Implementados pincéis limitados por região, canais de material/ocupação/água, comparação de voxels e paleta, pré-imagem versionada antes do despacho, reserva e comprovante HMAC persistente; restauração por nova proposta. Coordenadora/apoio só leem; desenvolvedora passa por consulta e revisão automática. Incerteza de Terrain/estrutura bloqueia também outra sessão do mesmo jogo.

Drafts têm estado de espera, monitor somente leitura, conferência automática de editor/Source/comprovante, liberação e retomada única com nova consulta/leitura. Inclui commit antes de estacionar, privacidade por sala, mudança de autorização e substituição do pedido por nova mensagem. Nenhum commit privilegiado ou reenvio de escrita. Reinícios/revogações que encerram o contexto exigem nova tarefa; o comprovante continua recuperável.

269 testes automatizados passaram na versão final, incluindo interrupção de retomadas e leitura resumida de Terrain; nenhuma falha, teste ignorado ou cancelado. Resultado em 017-all-tests-final.log.

Provas: Studio oficial no laboratório descartável publicado (136144147892210/10782267904) com relevo, água, pintura, alturas parciais, concorrência, resposta perdida e restauração integral. Codex gpt-6.2-sol e Gemini gemini-4-hydrogen pelo Antigravity reais fizeram consulta/revisão/aplicação de oito voxels; região restaurada. Electron/DPAPI/HTTP reais conferiram painel, prévias, restauração e Drafts em 720/1000/1440; Studio/IA simulados nessa prova visual. As simulações de equipe não validam amigos/contas/PCs independentes. Evidências: .local/017-terrain-native-proof.json, 017-terrain-models.json, 017-terrain-ui-proof.json e 017-all-tests-final.log. [Guia, uso e limites](TERRAIN_DRAFTS_017.md).

Publicação, certificado de assinatura, teste com amigos e estabilidade prolongada continuam com Diego. Commit/conflitos de Draft ainda são feitos no Roblox Studio. GitHub REST ainda depende do token próprio configurado no aplicativo. Não afirmar que o programa não tem mais limites de plataforma. Instalador local 0.17 conferido conforme o registro abaixo. Perfil real e repositório remoto preservados.

Instalador final 0.17.0 preservado em .local/release-0.17.0: 288226084 bytes; SHA-256 dd362c605337b9b45fd23eddef9aff2a4e2cfa47851fc3feef4bc9fbb91a2c68. Os 103 arquivos de fonte/avisos e o runtime oficial foram conferidos no ASAR. O executável abriu e reabriu uma cópia isolada do perfil de teste 0.16, preservando identidade, correlação privada, preferências, backups, cópias e cifragem, com inventários 11/8/5 e escrita desabilitada. CRC do instalador e hashes de seu payload aprovados; cópia preservada novamente conferida. 269 testes, 11 verificações nativas de Terrain, seis com Codex/Gemini reais e 11 de interface Electron passaram. Sem instalar sobre o perfil real, publicar código ou jogo, ou alterar o repositório remoto. Provas: 017-package-proof.json, 017-migration-proof.json, 017-installer-audit.json, 017-installer.json e 017-installer-crc.log.

---

# Continuidade — prévia 0.16

## GitHub, jogos web e correção de encerramento

Diego pediu em 09/12/2026 a conexão GitHub para futuros jogos CrazyGames. Entregues token fine-grained cifrado por jogo, API fixa, repositório privado, branch codex/, HEAD/leituras por tarefa, commit em lote com force=false, reserva/journal/snapshots e conferência de ancestralidade sem reenvio. Coordenadora única consulta/revisa automaticamente; apoio somente leitura. Funciona sem Studio. Há interface em três áreas, editor/revisão, base HTML5 com adaptador opcional SDK v3, conferência de arquivos, prévia Electron isolada e exportação ZIP. Não executa comandos/workflows/builds do repo, faz merge ou publica. Outro repositório exige outro espaço. Token fora de IAs/estado/portátil/prévia; autorização não reaproveitada após reabrir.

244 testes passaram: reservas, privacidade, correlação, persistência, GitHub, portabilidade e arquivos, incluindo eventos recebidos durante captura lenta. Hub e REST GitHub foram simulados; nenhum colaborador independente foi validado. Codex e Gemini/Antigravity reais fizeram consulta/revisão e um commit exato em fixture REST simulada (seis verificações). Electron/DPAPI/HTTP/ZIP/janela isolada reais: 13 verificações, tamanhos 720/1000/1440; conta/REST GitHub simulados. Conector desta conversa conferiu Diegum19/GameDev-AI-Studio privado, sem escrita remota. Falta token próprio do aplicativo/repositório escolhido para validar o REST real. Não afirmar que a credencial do Codex foi transferida ao programa.

O usuário mostrou ERR_STREAM_WRITE_AFTER_END durante encerramento do teste Electron. Corrigidos publish após fechamento, descarte/tratamento de streams encerrados e espera de trabalho nativo antes de fechar prévias. Sete testes HTTP passaram, incluindo EventSource aberto e fechamento durante trabalho nativo; a prova Electron completa terminou com exit 0 após a correção. Somente o processo próprio do teste com diálogo antigo foi encerrado, sem parar a instalação do usuário. Evidências: 016-tests-final.log, 016-shutdown-tests.log, 016-repository-models.json, 016-github-ui.json e 016-ui-verified-final.log. [Fluxo e limites](GITHUB_CRAZYGAMES_016.md). Publicação/assinatura/testes com amigos e uso prolongado continuam com Diego. Limitações Roblox da 0.15 permanecem documentadas.

A conferência do ASAR final aprovou 96 arquivos de fontes/avisos e o runtime oficial. O executável abriu e reabriu uma cópia isolada do perfil de teste 0.15: identidade, correlação privada, preferências, nome, backup/cópia e cifragem preservados, conta ChatGPT nativa conectada, escrita desabilitada e inventários 11/8/5. Mais 21 testes focados passaram após excluir também arquivos GitHub de credenciais dos anexos/pastas/caminhos editáveis. Evidências: 016-package-proof.json, 016-migration-proof.json e 016-credential-tests.log. Montagem anterior interrompida antes da entrega para incluir essa última proteção; usar somente o resultado de 016-build-final.log, conferir o payload e CRC antes de preservar o instalador.

Instalador final 0.16.0 preservado em .local/release-0.16.0: 288209935 bytes; SHA-256 ef2da54b06555e8adb574540e448983b3410a317d3ac7eb0dd3428a9bb4421cf. CRC/81 arquivos aprovado (aviso conhecido de dados NSIS após o ZIP). Auditoria extraiu somente para leitura o app.asar e o executável do instalador e confirmou bytes/hashes iguais aos arquivos executados no teste. Cópia final novamente conferida pelo SHA-256. Provas: 016-build-final.log (exit 0), 016-installer-crc.log, 016-installer-audit.json e 016-installer.json. Sem instalar sobre o perfil real, publicar GitHub, alterar o repositório remoto ou enviar jogo ao CrazyGames.

---

# Continuidade — prévia 0.15

## Edição e recuperação protegidas

Autorizado concluir os pontos restantes preservando reservas e privacidade. Usuário confirmou que não tem chave Gemini e escolheu Gemini pelo Antigravity. Publicação, assinatura e testes prolongados/com amigos continuam com Diego.

Entregues: catálogo derivado da API oficial (349 classes, 336 criáveis, 3.957 propriedades herdadas), consulta de tipos/enums, CAS editor/Source com documento aberto, mesclagem de três vias e rascunhos locais. Draft sem commit permanece incerto/reservado; o MCP real não tem capacidade RobloxScript para GetDrafts/CommitEdits. Não afirmar commit automático ou validação entre colaboradores independentes.

Análise abstrata de loaders/imports/nomes calculados e observações de tags/ValueBase sem executar código. Marcador persistente HMAC para comprovante de fontes sem replay; provas ausentes/duplicadas/adulteradas bloqueiam. Restauração humana de DataStore padrão por UpdateAsync/version/value/metadata/userIds, cópia anterior e comprovante em metadata. Ordered DataStores não recebem restauração sem versão. Assets com inspeção recursiva LZ4/ZSTD/XML limitada; pastas externas acompanhadas com versões e recuperação em pasta nova. Portátil desativa caminhos/monitoramento no outro PC.

230 testes passaram, incluindo reservas, privacidade, correlação e persistência. Studio real: seis verificações de tipos, documento aberto, CAS, mesclagem e perda de resposta/recibo com reinício do gateway; fixture própria removida. DataStore real: seis verificações em namespace sintético novo, sem jogadores reais. Codex/Gemini pelo Antigravity: contas reais e continuidade/coordenação/privacidade/persistência. Evidências privadas: 015-tests-verified.log, 015-editor-native.json, 015-data-native.json, 015-providers-native.json. Reinício físico da VM e colaboradores independentes não foram realizados nessa prova nativa. [Procedimentos e limites](COMPLETION_015.md).

Interface Electron/DPAPI: 16 verificações, 720/1000/1440, incluindo camadas editor/Source, mesclagem, catálogo, pastas e revisão/recuperação de valores; Studio/DataStore explicitamente simulados nesta prova. Instalador local 0.15.0: 288190388 bytes, SHA-256 e6474557e00954d10f28876b714860695cf5cce0eda95b39f8b97b284c97e421, preservado em .local/release-0.15.0. Fontes/avisos: 90 arquivos do ASAR conferidos; runtime oficial verificado; CRC/81 arquivos aprovado. Executável abriu/reabriu cópia isolada de perfil de teste 0.14, preservando identidade, correlação, preferências, nome, backups/cópias e proteção em disco; conta ChatGPT real conectada, ferramentas 8/6/3, escrita desabilitada. Sem instalar sobre o perfil real ou publicar. Provas: 015-completion-ui.json, 015-package-proof.json, 015-migration-proof.json e 015-installer.json.

---

# Continuidade — prévia 0.14

## Construção automática autorizada no publicado

Diego autorizou em 08/12/2026 as desenvolvedoras a construir, alterar e aplicar no Studio, inclusive publicados/Team Create. O humano autoriza o Studio/projeto, dá ideias, acompanha e testa com Play. A única coordenadora continua sendo consultada automaticamente antes da tarefa e agora revisa também o digest de cada alteração antes do envio. Publicação para os jogadores permanece separada. Esta decisão substitui aplicação exclusivamente humana das versões anteriores.

Executor central único, fila serial, CAS, identidade, reservas, proteção/contratos, snapshots e recibos nativos preservados. Autorização nativa presa ao DataModel/place/universe/geração e segredo removido do inventário público. Scripts compartilhados abertos na central ou com fonte editor/Source divergente são recusados. Retirada recuperável de grupos desativa scripts e arquiva em ServerStorage; restauração confere árvore, origem, sessão e estados. Resultado incerto bloqueia novas construções; não há reenvio. Importação portátil desativa construção. Coordenadora/apoio continuam sem ferramentas de escrita.

207 testes automatizados passaram, incluindo invariantes de reservas, privacidade, correlação, persistência, autorização, fila central, rejeição/revogação, recuperação cloud e portabilidade. Studio oficial: CAS publicado e restauração; seis verificações de criação/ativação/arquivo/restauração. Desenvolvedora e coordenadora Codex reais criaram inventário e teste no laboratório descartável, com revisões automáticas ({"completed":3,"stopped":3}). Play real do servidor confirmou Passed=true e asserts de quantidades, isolamento e saldo insuficiente. Fixtures próprias removidas e Play encerrado, sem publicar versão. Interface Electron/DPAPI: 12 verificações, 720/1000/1440, Studio explicitamente simulado nesta prova. Evidências privadas: 014-tests-final-current.log, 014-cloud-probe.json, 014-archive-native.json, 014-automatic-native.json, 014-automatic-play.json, 014-construction-ui.json.

Quatro papéis Codex reais também passaram pelo hub: três tarefas, duas retomadas após reserva, três revisões/aplicações centrais sem aprovação humana por alteração e restauração auditada da fixture. Três executores locais representam PCs; mesma conta local, sem colaboradores Roblox independentes. Prova: 014-team-automatic-native.json. Uma rodada anterior terminou sem escrita; a nova coleta conferiu o resultado real, não apenas status de conversa, e preservou o diagnóstico anterior em 014-team-automatic-first.json.

Instalador local 0.14.0 preservado em .local/release-0.14.0: 288133107 bytes; SHA-256 9e7a5021b8a186864bc8f961d77563a618ecc5128b29fe3284ef2c9cfa7ca65d. Os 80 arquivos de fontes/avisos do ASAR conferiram e o runtime oficial foi verificado. CRC/81 arquivos aprovado. Executável final abriu e reabriu uma cópia isolada do perfil de teste 0.13, preservando identidade, conversa/correlação, preferência, nome, relatórios, backup e cópia; DPAPI/login ChatGPT reais, ferramentas 8/6/3 e construção/escrita desabilitadas. Evidências: 014-package-proof.json, 014-migration-proof.json e 014-installer.json. Sem instalação no perfil real e sem publicação ao GitHub. [Fluxo, uso e limites](CONSTRUCTION_014.md). Reservas locais não obrigam editores externos; Drafts e replicação com contas/PCs independentes continuam sem validação. Distribuição/publicação, assinatura e testes prolongados/amigos seguem com Diego.

---

# Continuidade — prévia 0.13

## Gemini, Antigravity e seleção por papel

Autorizado por Diego adicionar Gemini e Antigravity; login Google já conectado, reutilizado pelo CLI oficial sem copiar tokens. Implementados provedor/modelo/esforço por papel, revisão conjunta e persistência por jogo. Gemini pelo Antigravity usa o catálogo da conta; API Gemini é conexão separada com chave protegida e fora do portátil. Catálogo nunca substitui modelo indisponível silenciosamente.

Roteador mantém conversa estável e transfere somente texto da mesma conversa entre provedores. Antigravity tem perfil/processo nativo por chat, sem customizações pessoais, permissões estritas e autorizações ACP restritas ao gateway/argumentos/sessão/uso único. Coordenadora única central e aplicação humana preservadas. API Gemini envia somente funções guardadas, repete assinaturas de pensamento, store=false e não repete operações após falha.

182 testes convencionais aprovados (dez novos de provedores); invariantes de reservas, privacidade, correlação e persistência passaram. Importação de histórico nativo Codex anterior validada com sessão real em 013-native-legacy.json. Validação registrada em 013-providers-native.json (contas e protocolos reais), 013-team-providers.json (quatro papéis reais; rede dos três PCs representada por executores locais), 013-providers-ui.json (16 verificações Electron/DPAPI; Google/API/catálogos simulados nesta prova), 013-native-google/proof.json e 013-native-deny/proof.json (gateway real e recusas de arquivo/comando/web). Sem chave Gemini real; esse caminho API ainda usa testes controlados. [Uso, dados e limites](MODELS.md).

Instalador local 0.13.0 gerado: 288,124,224 bytes; SHA-256: ea9a6a1f8a79ecb2d788d485543699249fd0c8befda81c5d132e3782c0715f53. Arquivo preservado em .local/release-0.13.0, com SHA256SUMS.txt. CRC/81 arquivos conferidos. 77 arquivos de fontes/avisos do ASAR conferiram; binário Antigravity não é redistribuído. Executável abriu e reabriu cópia isolada do perfil de teste 0.12, preservando identidade, preferência de esforço, conversa/correlação, nome, dois relatórios e backup/cópia; DPAPI/login ChatGPT reais, ferramentas 8/6/3 e escrita desabilitada. Evidências: 013-package-proof.json, 013-migration-proof.json e 013-installer.json. Sem assinatura ou instalação sobre o perfil real.

Distribuição/publicação, assinatura e testes prolongados/com os amigos continuam com Diego. O instalador novo é somente local. Publicados/Team Create permanecem somente leitura.

---

# Continuidade — prévia 0.12

## Seleção de modelo e esforço

Implementação autorizada especificamente por Diego; as demais pendências foram apenas informadas. Configuração guiada e atalho na conversa permitem escolher modelo e esforço por desenvolvedora e por coordenadora. Cada PC configura sua desenvolvedora; só a central configura a única coordenadora. A ajuda usa a seleção da desenvolvedora local.

Catálogo autenticado pelo Codex, validação de modelo/esforço, revisão otimista e armazenamento por jogo no banco protegido. Sem alteração de configuração global ou cópia de login. Turnos recebem modelo/esforço explícitos, mantêm histórico e preservam a seleção da tarefa em andamento. Preferências entram no portátil; modelos indisponíveis pedem nova escolha. Não há seletor de provedores externos nem delegação nativa automática nesta configuração.

Validação: 172 testes convencionais aprovados, incluindo oito testes novos de catálogo, rejeições, revisão concorrente, persistência/isolamento, transmissão, tarefa em andamento, ajuda, consulta obrigatória, correlação e permissão humana/central. Prova nativa: 12 verificações, troca Sol/baixo → Astra/extra alto, confirmação do próprio Codex e histórico privado preservado. Interface Electron/DPAPI: dez verificações, catálogo/respostas explicitamente simulados, 720/1000/1440. Evidências privadas: .local/012-model-settings-native.json, 012-model-settings-ui.json e 012-tests-final.log. [Uso e limites](MODELS.md).

Team Create/escrita publicada, recuperação de jogadores em produção e demais restrições da 0.11 permanecem como documentadas. Publicação, assinatura e testes de estabilidade/amigos continuam fora desta implementação, conforme Diego pediu.

---

# Continuidade — prévia 0.11

## Recuperação e edição avançadas

Diego assumiu distribuição/publicação, uso prolongado e teste com os amigos. Não há certificado de assinatura disponível. Esta etapa não publica Release nem instala sobre o perfil real.

Captura de DataStores pelo login do Studio, sem chave copiada, enumeração dos DataStores padrão/todos os escopos, ordered explícitos, valores/versões/metadados e relatórios de cobertura parcial. Arquivos externos: inventário de propriedades/candidatos literais, download oficial autenticado pelo MCP ou chave temporária opcional, CDN restrita, cofre/manifestos e pasta selecionada em lote. O arquivo publicado salvo também pode entrar automaticamente no cofre de lugares. Sem escrita em jogadores, uploads ou publicação de assets.

Editor ampliado para 39 classes, tipos de interface, enums, referências de instâncias e cores normalizadas. Movimentação confere destino/colisões/ciclos e impacto; restauração de propriedades gera nova proposta sem trocar fontes/filhos. AST resolve constantes/tabelas/índices e apresenta grafo/ciclos/incertezas. Duplicação de GUID com maiúsculas não contorna unicidade.

Protocolo nativo registra todos os despachos novos e espera o fim da chamada completa. Recuperação humana sem comprovante encerra a geração, exige barreira vazia, leitura, revisão e nova barreira/leitura. Cria estado observado auditado e libera a reserva sem reenvio ou falsa atribuição de execução. Legado sem rastreamento e VM diferente conservam bloqueio. Publicados/Team Create continuam somente leitura.

## Evidências da 0.11

164 testes convencionais passaram, incluindo invariantes de reservas, privacidade, correlação, persistência e portabilidade de manifestos/arquivos. Studio oficial: 20 verificações reais de tipos, referências, movimentação, restauração de propriedades, clone com GUID em maiúsculas, resposta/recibo perdidos e barreira durante despacho nativo atrasado. Fixtures locais removidas, nenhum jogo real alterado.

Roblox autenticado: enumeração real vazia e GetAsync sem valor no laboratório privado; não se afirma recuperação de jogadores preenchidos. Entrega/download real de 70.838 bytes do arquivo do laboratório, hash e recuperação do cofre, captura automática com OAuth do MCP e entrada no cofre de lugares. Não foi fornecida chave API real; o caminho alternativo usa testes HTTP controlados.

Electron/DPAPI: 13 verificações de novos fluxos, chave temporária limpa em falha, revisão humana sem reenvio e larguras 720/1000/1440; Studio e dados explicitamente simulados nessa prova. Evidências: .local/011-tests-final.log, 011-native-recovery-advanced.json, 011-recovery-advanced-ui.json, 011-asset-delivery-real.json. [Procedimento e limites](RECOVERY_ADVANCED_011.md).

Instalador local 0.11.0 gerado, sem instalação no perfil real ou envio ao GitHub: 288.108.753 bytes, sem assinatura. SHA-256: `f08a75a02b717021a38add2a73760e0fe108f10fc21b4519f588f694733539a8`. Os 69 arquivos de fontes/avisos do ASAR conferiram e o runtime oficial foi verificado. Executável abriu e reiniciou uma cópia isolada do perfil de teste 0.10, preservando identidade, conversa/correlação, nome, dois relatórios e backup/cópia; login ChatGPT conectado, ferramentas 8/6/3 e escrita desabilitada. Evidências: .local/011-package-proof.json, 011-migration-proof.json e 011-installer.json. Publicação/distribuição ficam com Diego.

Limites continuam explícitos: cobertura de referências conhecidas, dados que mudam durante captura, ordered explícitos, operações antigas não rastreadas, classes/propriedades fora da lista, sem exclusão destrutiva nem restauração automática sobre jogadores em produção. São limites de segurança/escopo, não integrações simuladas apresentadas como completas.

---

# Continuidade — prévia 0.10

## Interface, edição e recuperação

Interface revisada em 08/12/2026: nova hierarquia visual, superfícies/temas, guia rápido e navegação separada em Conexão e reservas, Código, Objetos, Revisões e Testes. Resumo humano de planos de objetos, detalhes técnicos recolhidos, atualização manual acessível e configuração automática oculta quando falta assinatura. A desenvolvedora continua consultando a única coordenadora automaticamente antes de tarefa/ajuda/retomada.

Editor: Script, LocalScript e ModuleScript; criação tipada de árvore de objetos/modelos, scripts novos de servidor/cliente desativados, comparação completa de propriedades/filhos/fonte e reserva do DataModel. Coordenadora/apoio só leem objetos. Propostas estruturais exigem consulta, leitura própria e reserva exclusiva @structure. Revogação/queda invalida revisão. Escrita publicada/Team Create permanece bloqueada.

UUID e namespace do projeto persistem no arquivo. Associação entre sessões é confirmação humana de identidade única; não remapeia por nome nem promete identidade imutável. Proteções/histórico/bloqueios seguem aliases confirmados; CAS confere atributos e unicidade. AST Luau 0.749 oficial verificado analisa sintaxe, aliases/caminhos e contratos estáticos; referências dinâmicas continuam limitadas.

Comprovantes nativos vinculados a operação/token/geração/sessão permitem reconciliar código e árvore concluídos sem reenviar. Prova ausente, adulterada, parcial ou perdida com a VM mantém bloqueio; uma simples leitura não o libera. Recibos ficam limitados aos 128 últimos despachos da VM. [Escopo e reprodução](ADVANCED_EDITING.md).

Recuperação portátil .gdas com senha, scrypt e AES-GCM, limite 256 MiB e dados-only/schemas confiáveis. Importa como novo espaço com nova chave DPAPI, renova credenciais da central, revoga integrantes/convites antigos, encerra sessões/tarefas e preserva incertezas. Cofre de anexos externos/JSON até 64 MiB e exportação Open Cloud de um escopo somente leitura, sem guardar chave. Open Cloud ainda sem prova com credencial real; não há restauração de jogadores em produção ou cobertura automática de todos os assets/DataStores. [Detalhes](PORTABLE_RECOVERY.md).

## Evidências da 0.10

154 testes convencionais passaram. Electron: 51 verificações do workspace e prova de configuração/proteção em 720/1000/1440, temas e renderer sem erros. IA/Studio/rede física dessa prova são simulados. Native Studio: 20 verificações de criação, três tipos de script, CAS, identidade, scripts desativados e reconciliação de fonte/árvore após perda de resposta injetada depois da execução real. Arquivo binário foi salvo e reaberto em outro DataModel: cinco verificações de identidade, histórico após confirmação e restauração auditada passaram.

DPAPI/Electron reais: sete verificações de recuperação entre raízes/chaves no mesmo usuário Windows, mensagem/correlação/memória, anexo JSON, arquivo nativo de 96.083 bytes e reabertura. Outro usuário Windows foi simulado nos testes convencionais, não validado fisicamente. Quatro papéis Codex reais e Studio local real passaram em três processos pelo mesmo login: 12 verificações, três propostas sequenciais, duas ajudas, retorno privado, aprovação idempotente e fixture restaurada. Inventários reais 8/6/3 (principal/coordenadora/apoio), sem aplicar pelas IAs.

Carga local cifrada: uma execução de 180.134 ms completou 1.092 tarefas e 109 repetições, outra de 180.225 ms completou 1.047 tarefas e 105 repetições. Ambas alternaram 1/2/3 desenvolvedoras e reiniciaram a central uma vez, sem duplicação ou vazamento observado. Na segunda, após coleta, heap 12.946.296 bytes (crescimento 5.008.640) e RSS 207.667.200 bytes (crescimento 149.123.072). Carga preserva histórico e aloca buffers/checkpoints; isso não é prova de ausência de vazamentos em dias de uso.

Executável empacotado abriu e reiniciou cópia isolada do perfil de teste 0.9: identidade, mensagem privada/correlação, nome, dois relatórios e backup de 67.989 bytes/cópia preservados. DPAPI e login ChatGPT reais, ferramentas 8/6/3 e escrita desativada. 65 arquivos do ASAR conferiram com fontes/avisos e Luau/updater estão incluídos. Não foi instalado sobre o perfil real.

Evidências privadas: 010-tests-final.log, workspace-ui-proof-010.json, setup-ui-proof-010.json, 010-native-advanced-proof.json, 010-native-identity-roundtrip.json, 010-portable-windows-proof.json, team-roblox-real-proof-010.json, 010-stability-proof.json, 010-package-proof.json e 010-migration-proof.json. Relatório Team Create da sessão publicada continua platformValidated=false/distributedWrites=false. Nenhum jogo real nem configuração global foi alterado.

## Distribuição

Release 0.9 publicada e conferida: https://github.com/Diegum19/GameDev-AI-Studio/releases/tag/v0.9.0. Repositório privado, target 178948108383c2cfdd822ef7926d2749ed209e04; instalador 287.358.920 bytes, digest SHA-256 24ed85fa91a371d63c447857970c1f72188b0bd3d165a2b6c4eff93c224326b6 coincide com o local.

Pipeline de assinatura e atualizador electron-updater 6.8.11 preparados. Conferem Authenticode do mesmo publicador antes do download aprovado/instalação, e novamente antes de instalar; guardam acesso individual ao GitHub protegido e fora do portátil. Sem certificado disponível, download/instalação automáticos ficam bloqueados. Não foi criado certificado artificial. Atualização manual preserva o perfil.

[Critérios externos restantes](READINESS.md): teste dos amigos/Team Create independente, assinatura real, Open Cloud com credencial real e uso prolongado. Simulações não habilitam escrita cloud.

---

# Continuidade — prévia 0.9

## Interface, coordenadora única e fila de recursos

Implementados os ajustes pedidos por Diego em 08/12/2026: removida a aba Desenvolvimento, o hero repetitivo e Liberdade para colaborar. Janela delimitada, com rolagem nos painéis internos; compositor visível, tarefas com pedido real/filtros/estado de revisão, topologia de uma coordenadora e três desenvolvedoras, fila por sistema/recurso, memória editável com histórico, busca e conferência dos backups.

A coordenadora central já era única. Nomes e instruções foram corrigidos; chats privados são contextos separados com a mesma coordenadora. Seus turnos locais também passaram a ser serializados. Novas ferramentas guardadas permitem manter memória técnica comum e reservar etapas durante a consulta automática. Escrita de jogo continua exclusiva da interface humana e publicados/Team Create continuam somente leitura.

Fila persistida com exclusão por sistema normalizado, script/caminho, espera sem turnos ociosos e retomada automática em uma nova identidade de tarefa, mantendo correlação de origem. Nova etapa exige consulta e leitura novas. Reservas de planejamento não substituem CAS/journal; prazo, queda ou revogação não liberam operação incerta. Descartar proposta não enviada é ação humana da central. [Protocolo e limites](COORDINATION.md).

130 testes convencionais aprovados, incluindo fila de três executores, revisão concorrente da memória, persistência criptografada, consulta tardia, FIFO, expiração, descarte e bloqueio incerto após reiniciar. Prova Electron/DPAPI real passou em 720×600, 1000×760 e 1440×980, nos temas claro/escuro; IAs, Studio e rede entre PCs explicitamente simulados. Codex real registrou e releu memória no modo local. Coordenadora Codex real de equipe também leu o Studio simulado, reservou a etapa, escreveu memória e devolveu orientação ao chat de origem. Inventários: desenvolvedora equipe 6, coordenadora 5 e apoio 2; nenhuma IA aplica código. Três processos locais separados também passaram: uma proposta de cada vez, nova leitura nas retomadas, duas ajudas, retorno privado e aprovações idempotentes. A prova de recuperação com bancos/cofre criptografados, atraso de 40 ms e resposta perdida passou; repetição não duplicou a restauração e a cópia integral antiga conferiu. Studio e modelos dessa prova foram simulados. Evidências privadas: team-roblox-simulation-proof-09.json, recovery-simulation-proof-09.json, 09-tests-final.log, workspace-ui-proof-09.json, coordinator-real-proof-09.json, team-coordinator-real-proof-09.json.

Instalador NSIS 0.9.0 gerado, 287.358.920 bytes; SHA-256 24ed85fa91a371d63c447857970c1f72188b0bd3d165a2b6c4eff93c224326b6. Os 49 arquivos de runtime/interface/manifesto conferiram com o ASAR. O executável abriu e reiniciou cópia isolada do perfil de teste 0.8: identidade, conversa privada/correlação, nome, dois relatórios, backup nativo de 67.989 bytes e cópia preservados sem duplicar. DPAPI e login ChatGPT reais, inventários 6/5/2 e escrita desabilitada. Relatório privado 09-migration-proof.json. A instalação real do usuário foi preservada. Computadores dos amigos e Team Create independente continuam pendentes. Nenhum jogo real foi alterado.

## Release privada 0.8

Publicada e conferida no GitHub: https://github.com/Diegum19/GameDev-AI-Studio/releases/tag/v0.8.0. Repositório permaneceu privado. Pré-lançamento com instalador e SHA256SUMS.txt; alvo f23daae8f0f609fcb77616b1b1763e323541fbaf. Tamanho e digest informados pelo GitHub coincidem com os 287.348.904 bytes e SHA-256 da 0.8. A Release 0.8 preserva o artefato anterior; não contém as mudanças da 0.9.

---

# Continuidade — prévia 0.8

## Jogos, proteção dos dados e conexão guiada

Espaços de jogos separados no desktop, com índices/chaves, bancos, conversas, sessões, reservas, equipes e backups próprios. Trocar exige ociosidade, encerra o backend anterior e renova tokens; referência Studio/escrita não é retomada automaticamente. Falha de abertura/índice recupera o jogo anterior. Nome e diretório legados preservados. Associação persistida a lugar publicado recusa outro lugar no mesmo espaço.

Dados do aplicativo criptografados em disco: SQLite em memória, lotes AES-GCM comprimidos com encadeamento, fsync, transações, checkpoint e lock do sistema. Migração conserva schema, rowids, índices, sequências e incidentes; exemplares antigos também são protegidos. Falha de armazenamento bloqueia o backend, corrupção de lote completo impede abertura e cauda não confirmada é descartada. Teste com queda de processo real conservou despacho confirmado e descartou transação aberta. Chaves por jogo usam safeStorage/DPAPI; credenciais nativas do Codex não foram copiadas. Resultados/sessões auxiliares, cofre e índice também são protegidos. Cópia exportada do lugar é arquivo normal; DPAPI não protege contra programas no mesmo usuário nem substitui recuperação portátil.

Assistente de instalação/login/rede implementado: diagnóstico, login oficial de dispositivo sem copiar senha/token, ajuda MCP, login Tailscale e compartilhamento HTTPS privado do hub em foreground. Configuração Serve existente é preservada. Verificação HTTPS inclui identidade da central e é identificada como local; não comprova acesso do PC do amigo. Não houve autenticação nem alteração real de encaminhamento Tailscale nesta etapa; comandos de rede foram simulados nos testes.

Editor: busca, linhas/caracteres, rascunhos criptografados com revisão otimista, recuperação com alerta de base diferente e indícios textuais de dependências. Recursos/contratos protegidos exigem confirmação humana adicional atual. Mudança da política ou caminho invalida revisão; caminho é conferido dentro do CAS nativo. Análise textual e regras por caminho/sessão não comprovam dependências semânticas nem identidade entre sessões. Criar/excluir scripts, editar objetos e escrita publicada/Team Create continuam pendentes/bloqueados.

122 testes convencionais aprovados. Electron/DPAPI reais comprovaram troca de jogos, ausência de dados privados no outro espaço, rascunho, revisão adicional e larguras 720/1000/1440 nos temas claro/escuro. Codex oficial real completou desenvolvedora → coordenadora → desenvolvedora com journal criptografado e retorno privado/correlação. Prova em Studio real e cofre/bancos criptografados usou três processos com IAs simuladas, atraso de 40 ms e perda da resposta: restauração não duplicou, duas propostas antigas foram recusadas, cópia conferiu byte a byte e fixture voltou ao estado inicial. Não valida PCs dos amigos ou Team Create independente.

Executável empacotado abriu e reiniciou cópia isolada do perfil de teste 0.7: nome/identidade, mensagem privada/correlação, dois relatórios e backup XML nativo de 67.989 bytes preservados; repetição manteve um backup/uma cópia, com dados protegidos em disco. Login ChatGPT existente e inventários 6/2/2 reais conferidos, escrita cloud desabilitada. Sem instalar no perfil real. Evidências privadas: .local/08-migration-proof.json, setup-ui-proof.json, app-proof-encrypted.json, recovery-real-proof.json e 08-tests-final.log.

Instalador inclui somente o executável oficial Codex 0.172.0 não modificado e avisos, com pacote npm conferido por SHA-512 e executável conferido por SHA-256 ao abrir. Recursos opcionais de voz não são distribuídos. Ícone próprio gerado a partir de SVG e metadados Windows incluídos. Assinatura de distribuição/atualização automática ainda pendentes; atualização manual conserva o perfil. Instalador NSIS 0.8.0 gerado com 287.348.904 bytes, sem instalar no perfil real. SHA-256: `341971C03740E2805AD0594391721C948348F53E467762672080B8B06E8DA474`. Os 46 arquivos de runtime/interface/manifesto do ASAR correspondem ao código nos campos relevantes; três arquivos do runtime oficial e o ícone externo conferiram por SHA-256. Metadados Windows identificam GameDev AI Studio 0.8.0. O payload ZIP interno passou no teste de integridade; a ferramenta identifica bytes adicionais esperados do invólucro NSIS. O instalador completo não foi executado sobre o perfil real.

[Guia, arquitetura e limites](SETUP_SECURITY.md) · [Critérios para ficar pronto](READINESS.md). Não é versão completa: além do teste com o amigo, faltam identidade persistente/replicação, reconciliação definitiva, objetos, análise semântica e recuperação portátil. Gemini/Claude/Antigravity não foram integrados; Diego fez uma pergunta sobre possibilidade futura. Nenhum jogo real foi alterado.

---

# Continuidade — prévia 0.7

## Backup do arquivo completo e restauração protegida

Backup humano de .rbxl/.rbxlx guarda os bytes completos do arquivo salvo em cofre local privado, com limite de 128 MiB, identidade/versão, criação exclusiva, fsync e SHA-256. Repetição não duplica nem substitui conteúdo diferente; arquivo corrompido/incompleto bloqueia a restauração. Voltar uma versão gera outra cópia para baixar/abrir separadamente. O original e versões mais novas permanecem preservados. Importar exige arquivo previamente salvo; não captura mudanças ainda abertas nem inclui DataStores/outros lugares/arquivos externos de assets.

ModuleScript da sessão identificada pode ser restaurado por nova proposta humana: snapshot de origem validado, fonte atual conferida, diff e aprovação separada. Aplicação usa reserva/CAS/journal/releitura e cria novos snapshots. A revisão do histórico bloqueia propostas antigas mesmo quando a fonte volta ao mesmo texto (A → B → A). Resultado incerto não é desbloqueado. Nomes/caminhos não são usados para remapear snapshots entre DataModels após reabrir o Studio.

Cofre, versões e restaurações são capacidades humanas da central/local; não foram acrescentadas às IAs. Snapshots privados da central não aparecem no desktop dos integrantes. Coordenação automática continua obrigatória para tarefas e ajudas das desenvolvedoras. Team Create/publicados continuam sem escrita.

96 testes convencionais aprovados. Rede simulada em três processos, com 40 ms de atraso e perda da resposta de aplicação, passou com Studio/arquivo/IA simulados e com Studio/arquivos reais (IAs ainda simuladas nessa prova). Repetir a aprovação não aplicou a restauração de novo; duas propostas antigas foram recusadas pelo histórico. Fixture local criada para o teste voltou ao estado inicial. Nenhuma alteração nos jogos reais existentes ou nas configurações globais.

Versões XML antiga/nova foram reabertas no Studio real em sessões separadas, preservando scripts, atributos, Part, contrato StringValue e terreno Grass/Sand. O arquivo antigo conferiu byte a byte, e guardar/restaurar cópia não substituiu o original. O cabeçalho/cópia binária tem teste sintético; a reabertura nativa desta etapa foi de XML. Prova Electron verificou seleção/importação, geração/download completo, diff, aprovação humana e quatro snapshots após restaurar.

Relatórios privados em .local/recovery-real-proof.json, recovery-simulation-proof.json, recovery-native-roundtrip.json, recovery-ui-proof.json e diretórios recovery-proof-*. Scripts públicos de prova: scripts/prepare-recovery-lab.mjs, prove-recovery.mjs e prove-recovery-ui.cjs. [Escopo, reprodução e fontes](RECOVERY.md). Nada dos arquivos do lugar, cofre ou evidências privadas deve ir ao Git.

Instalador NSIS 0.7.0 gerado (121.720.934 bytes), sem instalar no perfil real. Smoke do executável e migração de uma cópia do perfil de teste 0.6 passaram antes/depois de reiniciar: identidade, memória privada, decisão e dois relatórios antigos preservados; backup XML nativo de 67.989 bytes e cópia conferiram e não duplicaram em repetição. Inventários reais 6/2/2, escrita desabilitada. Os 35 arquivos de runtime/interface/manifesto do ASAR correspondem ao código final nos campos relevantes. Relatório privado .local/07-migration-proof.json. SHA-256 do instalador: `58CFDA103C534D9D34D690DD90407DFFCE8E0EA4E887E6A6478E1F041DD4B673`.

**Quanto falta:** há prévia local utilizável para testes; a versão completa ainda tem quatro frentes grandes: colaboração real entre PCs, edição/recuperação avançadas, isolamento/proteção dos dados e instalação/login/rede guiados. [Critérios para ficar pronto](READINESS.md). Não há base para converter versão ou quantidade de testes em percentual/data confiável. Credenciais/arquivos ainda não têm criptografia, runtime Codex é externo e rede física/Team Create independente aguardam validação.

## Fundação anterior: prévia 0.6

## Equipe dinâmica e novo painel

Diego confirmou que pode haver uma, duas ou três desenvolvedoras trabalhando, com colegas ociosas ou offline. Não exigir participação simultânea das três. A coordenadora continua obrigatória antes de toda tarefa/ajuda, acionada pela própria IA/programa, sem clique para encaminhar consulta.

Roster separa offline, ociosa, na fila, trabalhando, ajudando e trabalhando/ajudando. Ajuda auto prioriza menor carga e colegas livres. Indisponibilidade e prazo de ajuda retornam resultado explícito, persistido por autora/tarefa/payload; repetição não agenda outra IA. Queda, revogação, fim da origem e ajuda órfã interrompem a execução antiga. Esperas internas não renovam presença; consulta tardia não publica orientação válida. Nenhuma interrupção libera reserva de escrita incerta.

Novo painel inicial mostra métricas reais de atividade, equipe, tarefas do próprio humano, propostas em revisão e memória compartilhada. Atalhos abrem a conversa ou revisão correspondente. Conteúdo/títulos privados das colegas não entram no roster/painel. Layout e tipografia foram revistos; temas claro/escuro e larguras 1000/1280/1440 verificadas. Login conferido no início da tarefa passa a aparecer na interface automaticamente. O gráfico de papéis é decorativo, sem afirmar quatro modelos ativos.

77 testes convencionais aprovados. Novos casos cobrem equipes de 1/2/3, atividade simultânea, ajuda entre ocupadas, ociosidade sem turnos de IA, prioridade, timeout, desconexão explícita/silenciosa, persistência, privacidade, consulta tardia, ajuda órfã após reiniciar e proposta antiga recusada sem soltar reserva. Provas Codex reais com um e dois executores passaram: consulta obrigatória, continuação sem colegas, ajuda de colega ociosa e respostas no chat correto. Três processos/IA simulada e regressão Electron também passaram. As provas visuais simulam IA/login/Studio explicitamente; os testes Codex reais usam apenas o login local, sem validar os PCs/contas dos amigos.

Relatórios privados: .local/team-real-1-proof.json, team-real-2-proof.json, team-simulation-3-proof.json, availability-ui-proof.json e capturas overview-*-06.png. Comandos e detalhes em [Equipe dinâmica](TEAM_AVAILABILITY.md). Não enviar evidências privadas ao Git.

Instalador NSIS 0.6.0 gerado (121.715.376 bytes), sem instalação no perfil real. Executável empacotado abriu uma cópia isolada do perfil de teste 0.5 e passou após reiniciar: identidade/membro, mensagem privada, decisão e dois relatórios preservados; novo schema peer_results criado, login ChatGPT verificado, inventários 6/2/2 e escrita desabilitada. Relatório privado .local/migration-06-proof.json. Os 32 arquivos de runtime/interface/manifesto do ASAR correspondem ao código nos campos relevantes. SHA-256 do instalador: `198316630AC31A9E0680D594F421F77A57E55B59DC5BDF3EEC1D4727C6998E28`.

Permanecem pendentes: Team Create com colaboradores independentes, escrita cloud, objetos, restauração por versão/backup integral, sistemas protegidos/dependências, vários jogos isolados, runtime integrado, rede física e armazenamento seguro de credenciais. Esta etapa não libera essas capacidades. Nenhuma alteração no jogo real ou nas configurações globais do usuário.

## Fundação anterior: prévia 0.5

## Avanço atual: laboratório Team Create

Laboratório descartável separado salvo no Roblox com Team Create ligado, duas fixtures e uma conta local. Foram observados novos IDs de sessão após salvar, com fontes completas e GUIDs preservados. Leitura real do catálogo, atributos e das duas camadas de fonte funcionou; GetDrafts/GetDraftStatus/GetEditors/UniqueId ficaram desconhecidos por restrição do contexto MCP. Não houve commit/edição de código cloud pelo gateway nem lançamento público. O jogo real não foi alterado por este trabalho.

Interface humana recebeu diagnóstico somente leitura, comparação de hashes e relatórios persistentes, além de 12 cenários de conflito simulados com rótulo explícito. Relatórios não habilitam escrita; nenhuma ferramenta foi acrescentada às IAs. Troca de sessão, script errado, GUID duplicado (inclusive diferenças de maiúsculas), catálogo parcial ou identidade ausente bloqueiam equivalência.

64 testes convencionais aprovados, regressão em três processos com IA/Studio simulados e prova Electron aprovadas. Quatro papéis Codex reais leram o laboratório cloud pelo gateway, consultaram a coordenadora, trocaram duas ajudas, retornaram aos chats privados e produziram três propostas sobre a mesma fonte. PCs/contas dos amigos continuam representados pelo mesmo computador/login. Aplicação humana foi recusada por escrita desabilitada. A tentativa de habilitar escrita teve também uma recusa por seleção temporariamente indisponível (409); uma sondagem nativa separada confirmou a recusa específica cloud (403). Essas situações e seus motivos ficam separados na evidência, sem afirmar validação de replicação.

Instalador NSIS 0.5.0 gerado, sem instalar no perfil real. Smoke do executável passou antes e após reiniciar, em perfil isolado: login ChatGPT existente, mesma identidade/membro, inventários 6/2/2, referência cloud somente leitura e dois diagnósticos persistidos. Os 30 arquivos de runtime/interface/manifesto do ASAR correspondem ao código final nos campos relevantes. SHA-256: `822A356BE5AC9EEB35C7195DFD45B1514FDC8BF174558BF1A9AB25A8CFE5C4BB`.

Escrita Team Create/publicados permanece bloqueada. Ainda é necessário validar colaboradores independentes, Drafts/replicação reais, concorrência, atraso/desconexão, identidade e reconciliação distribuída. Uma comparação na réplica local e uma reserva SQLite não bastam para garantir escrita remota compartilhada. [Procedimento, fontes e limites](TEAM_CREATE_VALIDATION.md). Evidências privadas: .local/teamcreate-proofs, teamcreate-fixtures.json, teamcreate-native-guard.json, teamcreate-four-ai-proof.json, team-ui-proof.json e packaged-teamcreate-05-*.json. Não enviar esses arquivos ao Git.

## Fundação anterior: prévia 0.4

## Decisões de Diego

Três humanos/quatro papéis de IA, sem divisão permanente de sistemas. A desenvolvedora SEMPRE consulta automaticamente a coordenadora antes de continuar cada tarefa; o humano não encaminha mensagens. Sala coletiva, ajuda entre colegas, chats privados separados da desenvolvedora/coordenadora. Amigos indisponíveis: Diego autorizou simular os PCs e avançar na integração Roblox, preservando a proteção contra sobrescritas.

## Implementado

- Comunicação 0.3 preservada: convites, revogação, boot/geração, fila, memória, correlação, chats privados e ajuda assíncrona.
- Um Studio de referência selecionado pelo humano da central, compartilhado com as quatro IAs. Não é escrita distribuída em três Studios.
- Desenvolvedora: seis ferramentas (consulta, ajuda, estado, catálogo, leitura, proposta). Coordenadora e sessão de apoio: somente catálogo/leitura, em credenciais/inventários separados. MCP bruto, shell, apps e aplicação de código não são expostos.
- Proposta exige consulta concluída e leitura da versão pela própria autora na tarefa atual. Recibo persistido com membro/tarefa/boot/geração/shareId/script/hash. Nova seleção gera nova sessão, invalidando leituras/propostas antigas.
- Autoria/tarefa/sessão no journal local, diff e snapshots existentes. Histórico local anterior não é compartilhado. Só o humano da central seleciona Studio e aplica; integrante acompanha a referência e não controla seu Studio por este fluxo.
- Escrita somente em ModuleScript existente de lugar local não publicado. Reserva exclusiva, journal antes da rede, CAS no callback UpdateSourceAsync e verificação posterior continuam obrigatórios. Resultado incerto mantém bloqueio mesmo após expirar.
- Aplicação revalida autora/tarefa/sessão antes e após a leitura; revogação/tarefa falha ou substituída bloqueiam despacho novo. Encerramento aguarda aplicações pendentes antes de fechar os bancos.

## Evidências

52 testes convencionais passaram, incluindo três autoras concorrentes, scripts diferentes, leitura por autora/tarefa, revogação em voo, reinício, proposta obsoleta, corrida, incerteza, inventários, privacidade e bloqueio de aplicação no desktop do integrante.

Prova HTTP com três executores em processos separados passou com IA/Studio simulados e com quatro papéis Codex reais em Studio local real. Três propostas tiveram a mesma base; coordenadora e todas as desenvolvedoras leram a fonte pelo gateway; duas ajudas voltaram às colegas e as conclusões aos chats privados. Nenhuma escrita antes da revisão representada pelo harness local de teste. Uma aplicação local passou e as duas propostas obsoletas foram recusadas. Repetir a aprovação não escreveu novamente. Inventários reais: seis ferramentas na desenvolvedora, duas na coordenadora/apoio.

Usamos apenas o login ChatGPT local de Diego, sem API paga ou credenciais copiadas. Não valida PCs/contas dos amigos ou Team Create. O Studio Place3 observado era Baseplate local vazia, em Edit, placeId/universeId zero. Criamos só GameDevTeamGatewayTest; sua fonte foi restaurada por nova operação auditada e depois a fixture foi removida com identidade, atributo e fonte conferidos. A Baseplate voltou a zero scripts. Nenhuma publicação.

Prova Electron com IA/Studio simulados passou: equipe, convite, quatro cartões, ajuda/chats, seleção compartilhada, diff/autora e aplicação pela interface humana com CAS/snapshots. Resultados privados em .local/team-roblox-real-proof.json, team-roblox-simulation-proof.json, team-ui-proof.json e team-studio-cleanup.json; scripts reproduzíveis em scripts/prove-team-roblox.mjs e scripts/prove-team-ui.cjs.

Instalador NSIS 0.4.0 gerado, sem instalação no perfil real. Smoke do executável passou na criação e após reiniciar: SQLite, login ChatGPT, mesma identidade/membro, referência Studio real em leitura e inventários 6/2/2. Os 27 arquivos de runtime/interface do ASAR correspondem ao código atual, com comparação dos campos relevantes do manifesto transformado pelo builder. SHA-256 do instalador: `AE151C7FE2D87D0B19E3BF42F3F62FF44D9AB0E4F1D5AD7AAE28DCEA4D011341`.

## Limites e continuidade

Antes de escrita distribuída: identidade persistente, replicação Team Create/Drafts, vários Studios, testes de rede física/contas distintas e reconciliação definitiva de resultados incertos. Publicados/Team Create continuam sem escrita. GetDebugId é identidade de sessão da referência central, nunca equivalência entre PCs. Objetos, criação/exclusão, dependências avançadas, recursos protegidos, backup integral e isolamento completo entre jogos/equipes seguem pendentes.

Tailscale estava em NeedsLogin na última inspeção; nenhuma configuração global foi alterada. Somente serviço de equipe pode ser encaminhado por HTTPS privado. Instalador depende de Codex autenticado instalado; runtime integrado e login/rede guiados pendem. Credenciais locais/bancos ainda sem DPAPI/criptografia. O contexto compartilhado é escolhido por IA, sem filtro determinístico de todo dado pessoal.

Repositório Diegum19/GameDev-AI-Studio deve permanecer privado. Histórico original preservado; envio pelo conector e comparação SHA da árvore, pois o Git local não tem credencial direta. .local, bancos, provas, fontes do jogo e instaladores ficam fora do Git. [Arquitetura](ARCHITECTURE.md), [decisão da referência central](DECISIONS/002-team-studio-reference.md) e [protocolo/evidências Roblox](TEAM_ROBLOX.md).
