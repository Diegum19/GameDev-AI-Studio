# Roteiro

## Entregue nesta etapa

- [x] Ambiente, GitHub conectado e login Codex inspecionados.
- [x] Auditoria inicial de 13 candidatos com revisões e fontes.
- [x] Base escolhida e decisão registrada.
- [x] Codex real: dois threads, consulta, retorno e retomada após reinício.
- [x] Interface desktop pt-BR, temas, chats, decisões persistentes e consulta compartilhada opcional.
- [x] Núcleo SQLite: exclusão de reservas, geração, expiração, snapshots e rejeição de versão obsoleta.
- [x] Testes automatizados do núcleo e API local.
- [x] Primeiro empacotamento NSIS Windows gerado; conferência final em docs/VALIDATION.md.

## Próximas entregas

1. Conectar catálogo do Studio de teste em leitura; descobrir ferramentas e identidades estáveis.
2. Projetar gateway de escrita e testar caminhos alternativos, replicação e reconciliação.
3. Transferência/renovação de reserva, backup, diff, restauração e testes por versão.
4. Três membros: autenticação, isolamento por projeto e executor em cada PC. Transporte privado, ainda sem portas públicas.
5. Memória contextual, discussões automáticas limitadas, notificações, pausa/cancelamento explícito e indicadores reais de uso.
6. Instalador final com modos servidor/desenvolvedor, runtime oficial integrado, login guiado e atualização preservando dados.

## Pendências externas

- GitHub: repositório Diegum19/GameDev-AI-Studio confirmado privado após Diego criá-lo. Envios podem ser feitos pelo conector; o Git local ainda não tem credencial para fetch/push direto.
- Nenhuma instância Studio conectada na inspeção inicial. Não é necessário mexer no jogo real; um Studio de teste será utilizado para a próxima fase.
