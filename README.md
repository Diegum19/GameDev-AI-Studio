# GameDev AI Studio

Aplicativo Windows em desenvolvimento para três pessoas e quatro IAs construírem jogos juntas, inicialmente no Roblox Studio. Interface em português, identidade própria, reservas temporárias e memória persistente.

## Prévia 0.1 — o que funciona

Conversas locais com desenvolvedora e coordenadora via **Codex App Server real**, usando o login ChatGPT do próprio computador. A consulta à coordenadora publica somente o resumo escrito pelo humano e devolve a resposta para a conversa particular. Mensagens, sessões e decisões persistem. Temas claro/escuro e instalador Windows.

O núcleo de reservas e snapshots tem testes de concorrência e versão. Ainda não está conectado à escrita Roblox. A prévia **não edita jogos**, não conecta os computadores dos amigos e não contém os dois modos finais de instalação.

## Abrir

Use `dist/GameDev AI Studio Setup 0.1.0.exe` para instalar, ou `dist/win-unpacked/GameDev AI Studio.exe` para abrir a versão empacotada sem instalação. Codex CLI autenticado via ChatGPT deve estar instalado neste computador. Clique em **Conectar Codex**. Nenhuma chave de API paga é exigida pelo aplicativo.

Para consultar a coordenadora a partir do chat particular: marque **Consultar a coordenadora** e escreva o resumo que pode ser compartilhado. O texto completo do chat particular permanece nessa conversa. A sala coletiva recebe o resumo e a resposta da coordenadora.

Dados do desktop ficam em `%APPDATA%/gamedev-ai-studio/data`. Não apagar esta pasta para atualizar. Esta prévia ainda precisa de backup operacional e migrações de schema antes de receber dados essenciais.

## Desenvolvimento

Requisitos: Node >=24.13, pnpm e Codex. Dependências fixadas em pnpm-lock.yaml.

```powershell
pnpm install
pnpm desktop
pnpm test
pnpm test:codex
pnpm dist:win
```

`test:codex` usa turnos reais da assinatura: executar apenas ao validar mudanças na integração. Os testes unitários/API usam simulador explícito e banco temporário. `pnpm start` abre somente um servidor loopback e imprime a URL local com segredo de sessão; não compartilhar essa URL.

## Referências do projeto

- [Requisitos consolidados](PRODUCT_SPEC.md)
- [Auditoria dos 13 candidatos](docs/REUSE_AUDIT.md)
- [Escolha da base](docs/DECISIONS/001-base.md)
- [Arquitetura e limites](docs/ARCHITECTURE.md)
- [Validação executada](docs/VALIDATION.md)
- [Estado de continuidade](docs/STATUS.md)
- [Próximas entregas](docs/ROADMAP.md)
- [Controles e limitações](docs/SECURITY.md)

GitHub e Rojo não serão requisitos para os jogos. O repositório de desenvolvimento do aplicativo deverá ser privado. O motor de IA é o Codex oficial; não foi criado um modelo novo. Consulte THIRD_PARTY_NOTICES.md.
