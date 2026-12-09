# Terrain e fluxo de Drafts — 0.17

## Uso

Na central, selecione o jogo e o Studio corretos em **Roblox e alterações → Conexão e reservas**. Autorize a escrita e **Permitir construção neste Studio**. Peça o terreno em **Minha desenvolvedora**, indicando a área e o relevo desejado. A consulta à única coordenadora e a revisão de cada alteração são automáticas. As outras desenvolvedoras usam o mesmo executor central; coordenadora e apoio só consultam.

**Terrain** permite consultar coordenadas em studs e ver uma prévia superior. Propostas mostram antes/depois e quantidade de voxels alterados. O histórico prepara uma restauração como nova operação, relendo a região atual. No modo humano ela exige aprovação; a IA passa pela revisão da coordenadora. Região maior é construída por etapas. A prévia superior não representa uma renderização 3D: confira aparência e jogabilidade com Play.

Quando o Roblox mantém a mudança como Draft, a tarefa fica aguardando. Faça o commit pelo painel **Drafts do Roblox Studio**. O aplicativo observa editor e Source e consulta o comprovante automaticamente; depois libera a reserva e retoma a tarefa com outra consulta à coordenadora e leitura atual. Não precisa reenviar o pedido nem apertar “conferir” no programa. Um conflito continua bloqueado para revisão no Studio.

## Proteções

- Grade de 4 studs, até 32768 voxels e 64 células por eixo por proposta; no máximo 32 pincéis. Caixas, elipsoides, grades de altura interpoladas e modos add/subtract/paint/water/drain/clear. `clear` afeta somente a forma na região explícita; não chama `Terrain:Clear()`.
- As IAs recebem hash integral, paleta e observação de superfície limitada a 16×16 blocos, para não exceder o contexto em regiões complexas. Cavidades podem exigir outra faixa Y. Os snapshots completos ficam no executor para o CAS, versões e recuperação.
- Leitura e escrita dos três canais: SolidMaterialIndex, SolidOccupancy e LiquidOccupancy. Slots personalizados e ocupações em bytes são preservados. A paleta inteira participa do hash e da comparação. Nenhum slot global é criado/modificado. Um voxel completamente sólido desloca a água, como determina o motor Roblox; isso já aparece na prévia aprovada.
- Região e paleta comparadas novamente imediatamente antes de um único WriteVoxelChannels limitado, sem yield entre a comparação final e a escrita. Autorização, DataModel, identidade do Terrain, época, prazo, proteção humana, histórico e reserva são obrigatórios.
- Terrain reserva o ramo Terrain; operações estruturais reservam o Studio inteiro e entram em conflito com essa reserva. Na equipe, o planejamento usa @structure, sem conceder a mesma vez a duas desenvolvedoras. Isso é deliberadamente conservador.
- Journal e pré-imagem versionada persistidos antes do despacho. Comprovante HMAC no Terrain depois da verificação dos canais. Recuperação no mesmo lugar/universo sem reenvio, inclusive ao trocar o DataModel, se o atributo estiver preservado. Os 120 comprovantes recentes e pendências são retidos; comprovantes antigos já concluídos podem ser removidos do Terrain. Falta de prova mantém o bloqueio.
- Se a chamada terminar sem marcador, o humano pode revisar a região após uma barreira nativa, guardar o estado observado e encerrar a pendência. Isso não atribui conclusão à operação anterior. A versão anterior permite preparar outra restauração protegida.
- Drafts não usam CommitEdits, cliques automáticos ou troca de contexto para contornar RobloxScriptSecurity. O monitor só lê e reconcilia operações já enviadas, em lotes de até oito scripts. Nenhuma escrita antiga é repetida.
- Retomada local mantém o pedido original no chat privado e persiste a ligação entre as etapas. Nova mensagem, mudança de autorização/Studio, reinício da tarefa ou revogação impedem a retomada antiga. Na equipe, a etapa recebe outro ID e precisa consultar novamente a coordenadora. O estado compartilhado não inclui Drafts locais ou de outra sala.

## O que foi validado

| Prova | Resultado e alcance |
| --- | --- |
| Testes automatizados | Reservas, conflitos de voxel/paleta, privacidade, correlação, persistência, confirmação de Draft e retomada única, inclusive commit antes de estacionar a tarefa. Studio/modelos e rede entre PCs são simulados nesses testes. |
| Studio MCP oficial | Laboratório descartável publicado 136144147892210, universo 10782267904. Relevo, água, pintura, alturas parciais, recusa de edição concorrente, resposta perdida, comprovante e restauração dos canais originais. |
| Modelos oficiais | Desenvolvedora Codex gpt-6.2-sol e coordenadora Gemini gemini-4-hydrogen pelo Antigravity, com contas reais. Consulta automática, revisão e escrita real de oito voxels; região restaurada. Não representa quatro contas/PCs independentes. |
| Electron | HTTP e cofre DPAPI reais, prévias antes/depois, aprovação, restauração, painel de Draft e tamanhos 720/1000/1440. Studio e contas simulados nessa prova visual. |

Evidências locais: `.local/017-all-tests-final.log`, `017-terrain-native-proof.json`, `017-terrain-models.json`, `017-terrain-ui-proof.json`. Elas não são incluídas no instalador por conter dados do ambiente de teste.

## Limites para lançamento

O commit efetivo e a resolução de conflitos de Draft continuam dependendo do Roblox Studio. Contas/PCs independentes e estabilidade prolongada continuam com Diego e os amigos. Publicação e assinatura continuam separadas; sem certificado, atualização automática permanece desabilitada. A integração GitHub ainda exige conectar o token próprio do aplicativo para validar o REST real. Não há chave Gemini por API; o login real Antigravity foi validado. Propriedades restritas, arquivos externos inacessíveis e dependências dinâmicas continuam sujeitos aos limites descritos em [READINESS](READINESS.md).

Referências consultadas: [Terrain e canais de voxels](https://create.roblox.com/docs/reference/engine/classes/Terrain), [ScriptEditorService](https://create.roblox.com/docs/reference/engine/classes/ScriptEditorService), [DraftsService](https://create.roblox.com/docs/reference/engine/classes/DraftsService). O teste real de permissões, além da documentação, continua obrigatório para cada contexto de escrita.
