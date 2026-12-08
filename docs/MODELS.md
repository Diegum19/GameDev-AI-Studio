# Modelos e esforço — 0.12

Abra **Configuração guiada → Modelos e esforço** ou o botão **Modelo e esforço** na conversa. Clique em **Carregar modelos da minha conta**; escolha o modelo, o esforço e **Salvar seleção** em cada cartão.

- **Minha desenvolvedora:** cada integrante configura sua própria IA no seu computador. O mesmo ajuste vale para a ajuda enviada aos colegas.
- **Coordenadora compartilhada:** somente o humano da central configura a única coordenadora da equipe. Seu chat privado usa a mesma seleção da sala coletiva e das consultas automáticas.
- Opções de esforço: baixo, médio, alto, extra alto e máximo, quando anunciadas pelo modelo. A interface não permite uma combinação incompatível. Alguns modelos também podem anunciar mínimo ou nenhum esforço adicional.

O catálogo vem de `model/list` no Codex oficial com o login ChatGPT deste computador; não é uma lista fixa nem promessa de acesso a todos os modelos. O catálogo pode ser atualizado e cada gravação confere a seleção novamente. A alternativa com delegação nativa automática (`ultra`) fica fora deste seletor para preservar os quatro papéis coordenados e guardados do aplicativo. Essa escolha não integra Gemini, Claude ou outro provedor externo.

Cada jogo mantém suas próprias seleções no banco local protegido. O arquivo global de configuração e as credenciais do Codex não são alterados. Preferências acompanham a recuperação portátil, mas o novo computador precisa fazer seu próprio login; um modelo indisponível deve ser escolhido novamente, sem substituição silenciosa.

As tarefas da desenvolvedora já em execução mantêm o modelo/esforço até terminar. Consultas da coordenadora já iniciadas também conservam sua seleção. Novas tarefas/consultas usam a preferência nova. A troca reaproveita o histórico do chat e passa `model`/`effort` explicitamente ao turno, inclusive ao retomar uma sessão anterior. Antes de haver uma escolha própria, o comportamento anterior do Codex é preservado. Salvar a opção padrão seleciona o recomendado do catálogo e seu esforço padrão.

Troca de modelo não modifica reservas, proteção de recursos, privacidade, correlação, consulta automática obrigatória ou a exigência de aplicação humana. As IAs não recebem ferramenta para mudar modelos. Preferências têm revisão otimista para impedir que uma janela sobrescreva uma seleção recém-salva por outra.

Validação real: dois trabalhos com desenvolvedora → coordenadora → desenvolvedora, confirmação nativa por `thread/resume` de GPT‑6.2 Sol/baixo e GPT‑6.2 Astra/extra alto, histórico preservado e correlação privada. Doze verificações passaram. A prova não usa o Studio nem altera jogo. Electron/DPAPI reais passaram em dez verificações da interface, com catálogo/respostas simulados explicitamente e larguras 720/1000/1440.

Reprodução: `pnpm test:models`, `pnpm test:models:ui` e `node --test test/model-preferences.test.mjs`. Evidências privadas em `.local/012-model-settings-native.json`, `012-model-settings-ui.json` e `012-tests-final.log`.

[Protocolo oficial de modelos e turnos](https://developers.openai.com/codex/app-server/) · [Limites que permanecem no programa](READINESS.md).
