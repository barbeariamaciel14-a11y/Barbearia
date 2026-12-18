# Barbearia Maciel
Com Node.js 22 ou superior, execute npm ci e npm start. Acesse http://127.0.0.1:3187 e use Minha conta > Criar conta. O cadastro público cria apenas clientes. Para ativar o proprietário acesse http://127.0.0.1:3187/admin e use o código privado do arquivo .env.admin gerado na primeira execução local. Após a ativação entre com CPF e senha. Não compartilhe o código. Guarde o código de recuperação. O PostgreSQL embarcado salva dados em .localdata e serializa operações na API. Não há sincronização automática com a nuvem.

Em Gestão, configure Funcionamento, endereço, WhatsApp e logo. Cadastre um barbeiro e um serviço ativo. Informe preços em reais, como 25 ou 25,50. Os horários usam Manaus com intervalos de 15 minutos. Cadastre fotos por URL HTTPS e avaliações autorizadas no catálogo. Os planos VIP e cupons são informativos. O pagamento registra o valor integral do serviço. Os resgates ficam no extrato para conferência presencial.

## Neon e Vercel
O esquema já foi aplicado ao projeto divine-water-85253514. Execute schema.sql apenas em banco novo. Para usar Neon defina DATABASE_URL no ambiente do servidor com a conexão PostgreSQL segura do console. Nunca envie o segredo ao navegador. Para um banco sem proprietário configure ADMIN_SETUP_KEY como segredo aleatório de pelo menos 32 caracteres no servidor. Ative a conta em /admin e retire essa variável após a ativação.

Na Vercel importe a pasta do projeto, use Other, saída public e configure DATABASE_URL como segredo de produção. A função está em api/index.js. Valide o acesso aos três perfis antes de divulgar. O banco filtra consultas da agenda com allowed e impede conflitos por exclusão GiST. A API controla as demais permissões. Falta implementar isolamento por perfil em todas as tabelas do banco antes de liberar para operação comercial.

npm test executa testes locais com PostgreSQL embarcado sem dados persistentes. O teste local de sobreposição cobre a API, sem a extensão GiST do Neon.
O catálogo inicial reproduz os seis preços do ZIP recebido. Em Gestão use os atalhos dos serviços, confira os valores em reais e informe a duração. Ao ativar o primeiro serviço, apenas serviços ativos do sistema aparecem. Dados armazenados no navegador pelo site anterior não foram migrados.
Galeria de cortes — no painel do proprietário ou barbeiro, escolha Adicionar foto. Tire uma foto ou selecione do aparelho, dê um nome ao corte e confirme a autorização. As fotos ficam no banco ativo. Cada barbeiro pode excluir as próprias fotos e o dono pode excluir qualquer foto. Em celulares, a opção de câmera depende do navegador e das permissões do aparelho.
Acesso por CPF e senha. No modo local, mantenha uma cópia privada de .env.cpf junto ao backup de .localdata. Sem a chave, os CPFs cadastrados não podem ser localizados. Para Neon configure CPF_KEY no servidor antes de cadastrar contas, com 32 bytes aleatórios em hexadecimal. Mantenha a mesma chave em todos os servidores que acessam o mesmo banco. Nunca publique a chave. O código de recuperação é exibido uma vez no cadastro.


No painel administrativo, Agenda > Agendar abre a opção Sem cadastro. Informe nome e telefone com DDD. O telefone é visível apenas ao proprietário. Reservas sem conta não geram pontos. Para bancos antigos aplique o ALTER TABLE agenda ao final de schema.sql.
