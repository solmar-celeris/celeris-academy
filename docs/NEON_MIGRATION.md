# Migração Celeris Academy — prévia isolada

Esta branch do GitHub não substitui o login e os portais existentes. A rota /neon-preview permite testar cadastro, login, verificação de e-mail por código, recuperação por código e consulta curricular com o Better Auth gerenciado. O caminho /api/auth é o proxy oficial do SDK. Os dados acadêmicos passam por uma rota do servidor, não pela Data API. A Data API deve permanecer desativada neste desenho.

## Ambiente de testes

- Projeto Neon: icy-night-72114908
- Branch Neon: migration-supabase (br-muddy-snow-b67r79gw)
- Banco: neondb
- Variáveis exclusivamente no servidor: DATABASE_URL (conexão da branch de testes), NEON_AUTH_BASE_URL (URL Auth da mesma branch) e NEON_AUTH_COOKIE_SECRET (segredo aleatório de pelo menos 32 caracteres).
- Configure as variáveis em .env.local ou no ambiente isolado do Worker; não exponha nem versione valores reais.
- O domínio de teste deve ser autorizado no Better Auth. Não altere o domínio do site publicado durante esta etapa.

## Contrato de segurança

O servidor valida a sessão do SDK; nunca aceita user_id, role ou status do cliente. Cada consulta executa em uma transação com SET LOCAL ROLE academy_app e set_config('academy.user_id', ID validado, true), seguida de private.sync_own_profile(). O papel não possui login nem BYPASSRLS. A credencial de conexão é privilegiada e deve ficar exclusivamente no servidor; jamais disponibilize SQL arbitrário ao cliente. RLS decide quais registros podem ser retornados. Perfis são alunos por padrão e só ficam ativos após confirmação de e-mail. A sincronização não promove administradores.

## Testes antes da integração

1. npm install; npm run typecheck; npm run build; npm run build:cloudflare.
2. Rode npm run dev e abra /neon-preview com a configuração de testes.
3. Cadastre uma conta de testes, confirme o e-mail e faça login; confira as duas trilhas gerais.
4. Recarregue, saia, teste senha incorreta e recuperação por OTP.
5. Verifique que POST /api/neon-preview/profile sem sessão ou com origem diferente é negado.
6. Teste perfis de aluno, tutor e administrador e a visibilidade setorial antes de publicar.

## Pendências

A estrutura inicial do Supabase foi parcialmente reconstruída na branch Neon; não é uma exportação fiel do banco original. Ainda faltam os usuários e registros antigos, avaliações, certificados, mídias, autorização administrativa completa e adaptação das telas /login, /cadastro, /update-password, /portal e /admin. Senhas antigas não são transferíveis diretamente ao Better Auth. Não publique esta branch como substituta da Academy existente. Não há build nem teste de navegador confirmado neste commit.
