# GitHub e jogos web — 0.16

Pedido de Diego em 09/12/2026: conectar GitHub para desenvolver futuramente jogos web e depois lançá-los no CrazyGames. GitHub guarda o código e as versões; não é um motor de jogos. O destino continua separado do Roblox: não converte automaticamente um mapa, scripts Luau ou assets Roblox em um jogo de navegador.

## Começar

1. Em **Seus jogos**, crie um espaço para o novo jogo. Use um repositório privado próprio para ele. No GitHub, crie o repositório com **Private** e um README inicial.
2. Abra **GitHub e jogos web → Conta e repositório**. O botão **Abrir criação de token** leva ao GitHub oficial. Crie um token **fine-grained**, com validade, somente os repositórios do jogo e permissão **Contents: Read and write**. Metadata é incluída pelo GitHub. Não é necessário conceder workflows ou administração. Confira sempre as opções antes de gerar.
3. Cole o token apenas no campo protegido do aplicativo e use **Conectar GitHub**. O campo é apagado imediatamente ao enviar. O acesso do Codex/GitHub nesta conversa não é transferido ao aplicativo. Token não deve ser enviado em chat.
4. Carregue os repositórios privados, escolha o jogo e crie uma branch **codex/**, por exemplo `codex/game-web`. Para retomar, selecione essa branch existente. A branch principal não recebe as aplicações desse fluxo.
5. Use **Permitir construção nesta branch** para autorizar execução com revisão automática da única coordenadora. A autorização é da sessão, não um botão para consultar a coordenadora. Ao reabrir, selecione e autorize novamente. Cada amigo usa sua própria IA; a referência GitHub e os commits passam pela central.
6. Na conversa da desenvolvedora, peça a etapa do jogo web. A consulta à coordenadora continua obrigatória. As IAs consultam catálogo, leem arquivos e propõem mudanças pelo gateway. Coordenadora e apoio têm somente leitura. Sem construção autorizada, propostas aguardam a revisão humana na aba **Arquivos e versões**.

O token fica cifrado com a chave protegida pelo Windows deste jogo. Não vai às IAs, estado da interface, exportação portátil, ZIP do jogo ou janela de prévia. Desconectar remove a credencial local e interrompe novas construções. Revogue também o token no GitHub quando desejar encerrar o acesso remoto. Uma nova máquina precisa da própria conexão.

## Criar e testar um jogo

**Preparar base HTML5 para revisão** cria uma proposta inicial com HTML/CSS/JavaScript, canvas, controles básicos, loop e adaptador opcional do SDK HTML5 v3. A proposta não substitui arquivos de jogo existentes e preserva um README anterior. É uma base de desenvolvimento, não um jogo final pronto nem uma integração CrazyGames certificada.

A desenvolvedora pode editar os arquivos UTF-8 pela ferramenta `repository_propose`; o humano também possui editor e revisão. Para arquivos novos é preciso ler primeiro o caminho inexistente. Binários, imagens grandes e materializações de motores podem ser adicionados pelo GitHub/fluxo de build do projeto; a ferramenta de texto não modifica bytes binários. Limites por proposta: 40 arquivos, 128 KiB por fonte e 2 MiB no total. Nenhum comando, dependência, hook ou workflow do repositório é executado pelo aplicativo.

Em **Prévia e exportação**, escolha a pasta que contém o build pronto e seu `index.html`: vazia para a raiz, `dist` quando essa for a saída do motor. HTML/CSS/JavaScript sem compilação podem ser testados diretamente; Unity/Godot/Vite e outros motores precisam primeiro gerar e guardar seu build. A prévia abre em origem, janela e sessão isoladas, sem Node, preload, token ou acesso às APIs do aplicativo. Permissões e rede são limitadas; não é uma reprodução completa do ambiente CrazyGames.

**Exportar ZIP do jogo** confere os hashes Git e cria pacote estático com index.html na raiz, sem sobrescrever um arquivo local existente. Limites locais: 1.500 arquivos, 64 MiB por arquivo e 128 MiB por pacote. Links, submódulos não materializados e ponteiros Git LFS são recusados. Credenciais, configurações pessoais e workflows são excluídos. Confira os avisos de caminhos absolutos, recursos externos e tamanho. A conferência não executa gameplay, mede carregamento inicial nem certifica compatibilidade/SDK.

## Proteção dos commits

Cada proposta é vinculada ao repositório privado, branch, sessão, autor, tarefa, leitura e HEAD. Um único commit reúne o lote e preserva o commit anterior como pai. O aplicativo usa `force: false`, confirma HEAD antes do envio e nunca faz merge, force-push, Pages ou envio ao CrazyGames. Se outra edição avançar, é preciso reler e preparar proposta nova.

A reserva cobre a branch durante a aplicação. Journal e snapshots antecedem o envio da referência. Se a resposta ficar incerta, a reserva permanece mesmo após o prazo. A conferência procura o SHA exato na história remota, inclusive como ancestral de edições posteriores; nunca repete a escrita para adivinhar o resultado. Sem prova suficiente, mantém bloqueio. Interrupções não retomam silenciosamente uma aplicação antiga. Propostas de outro membro/tarefa, geração revogada ou sessão antiga são recusadas.

Os arquivos do repositório são dados não confiáveis, não instruções superiores para a IA. Não há acesso livre a filesystem, shell ou API GitHub genérica pelos agentes. O espaço associa-se a um repositório; outro jogo/repositório exige outro espaço. A exportação portátil conserva histórico e associação, mas desativa conexão/autorização e omite o token.

## Publicar no CrazyGames

O fluxo final é desenvolver → revisar/testar → gerar build HTML5/WebGL → exportar ZIP → enviar pelo portal de desenvolvedores. O aplicativo não envia, aceita termos nem publica por você. A plataforma decide a aprovação do jogo.

Documentação conferida em 09/12/2026: caminhos do pacote devem ser relativos; SDK é opcional no Basic Launch e obrigatório no Full Launch. Limites atuais da plataforma incluem 1.500 arquivos, 250 MB totais, 50 MB iniciais (20 MB para elegibilidade da página inicial móvel). Sem SDK, o tamanho total é usado como tamanho inicial. Os limites de exportação locais do aplicativo são menores. Jogo, assets, direitos, controles, desempenho, integração e metadados precisam ser revisados antes do envio.

Fontes oficiais: [Requisitos técnicos](https://docs.crazygames.com/requirements/technical/), [SDK atual e motores](https://docs.crazygames.com/sdk/intro/), [Portal](https://developer.crazygames.com/), [Tokens restritos](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens), [Atualização protegida de referências Git](https://docs.github.com/en/rest/git/refs).

## Validação

- REST GitHub e credencial simulados: commits, concorrência, HEAD obsoleto, leitura por tarefa, privacy gate, árvore incompleta, caminhos/links, digest, revogação, perda de resposta e ancestralidade.
- Hub real com executores/contas simulados: consulta obrigatória, revisão compartilhada, correlação, privacidade, uso sem Studio e recusa de leitura de outro membro/sessão.
- Codex e Gemini/Antigravity oficiais com contas reais: consulta e revisão automática de um commit exato numa fixture REST simulada, sem Roblox. Isso valida o uso das novas ferramentas pelas IAs; não valida escrita em repositório GitHub real.
- Electron/DPAPI/HTTP reais: token protegido, revisão, ZIP, janela isolada e tamanhos 720/1000/1440. GitHub REST/conta explicitamente simulados nessa prova.
- Conector GitHub desta conversa confirmou que `Diegum19/GameDev-AI-Studio` permanece privado. Não foram transferidas credenciais ao programa nem feitas escritas remotas.

Falta conectar a conta dentro do aplicativo para validar o REST com token real e o repositório de jogo escolhido. Não declare esse teste concluído sem a credencial e a prova. O instalador local não publica código, atualiza o jogo real ou substitui os testes da equipe.
