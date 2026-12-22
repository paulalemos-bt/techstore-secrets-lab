# Relatório Detalhado de Auditoria DevSecOps e Remediação

Este documento registra os 20 problemas de segurança, erros de código e falhas de infraestrutura identificados no repositório **techstore-secrets-lab**, junto com as respectivas correções e justificativas técnicas.

---

### 1. Senha do Banco de Dados no JSON
* **Local:** `config/credentials.json`
* **Problema:** Usuário e senha do banco gravados em texto limpo (`adminTechstore` e `Techstore@123`).
* **Risco:** Acesso não autorizado ao banco por qualquer pessoa com acesso ao repositório.
* **Correção:** Remoção dos valores reais e substituição por marcadores de posição no arquivo de modelo.
* **Justificativa:** Credenciais de banco não devem ser versionadas em arquivos do código.

### 2. Chave de API de Pagamento no JSON
* **Local:** `config/credentials.json`
* **Problema:** Chave de API de pagamento gravada em texto puro (`payment.apiKey`).
* **Risco:** Uso fraudulento da API de pagamentos por terceiros e geração de custos ou transações indevidas.
* **Correção:** Remoção da chave do arquivo e migração para variável de ambiente `PAYMENT_API_KEY`.
* **Justificativa:** API Keys são equivalentes a senhas e devem ser gerenciadas via variáveis de ambiente.

### 3. Token de Comunicação Interna no JSON
* **Local:** `config/credentials.json`
* **Problema:** Token de API interna em texto limpo (`internalApi.token`).
* **Risco:** Bypasses em autenticações de microserviços e chamadas não autorizadas.
* **Correção:** Migração para variável de ambiente `INTERNAL_API_TOKEN`.
* **Justificativa:** Tokens de serviço devem ser injetados pelo ambiente de execução.

### 4. Exposição de Segredos em Logs
* **Local:** `scripts/backup.js`
* **Problema:** Uso de `console.log` imprimindo a chave/senha na tela.
* **Risco:** Vazamento de segredos em históricos de execução do servidor, agregadores de logs e saídas de CI/CD.
* **Correção:** Remoção da instrução que exibe a credencial no console.
* **Justificativa:** Ferramentas e rotinas devem registrar o status de eventos, jamais o valor de segredos.

### 5. Erro de Execução por Variável Não Declarada
* **Local:** `scripts/backup.js`
* **Problema:** Uso da variável inexistente `senhaTesteBackup123` dentro do template string.
* **Risco:** Falha crítica na execução do script (lançamento de exceção `ReferenceError`).
* **Correção:** Substituição da referência incorreta pela validação da variável de ambiente adequada.
* **Justificativa:** Garante a estabilidade e o funcionamento correto da rotina de backup.

### 6. Credenciais de Banco Hardcoded em Código Fonte
* **Local:** `src/config.js`
* **Problema:** Credenciais fixadas no objeto retornado por `getDatabaseConfig()`.
* **Risco:** Impossibilidade de alterar credenciais sem modificar o código e refazer o deploy.
* **Correção:** Leitura dinâmica através do `process.env`.
* **Justificativa:** Alinhamento ao III fator do *12-Factor App* (Configurações no Ambiente).

### 7. Uso do Usuário Administrador `root`
* **Local:** `src/database.js`
* **Problema:** Conexão forçada como `username: "root"`.
* **Risco:** Violação do Princípio do Menor Privilégio (*PoLP*). Um ataque bem-sucedido concede acesso total ao SGBD.
* **Correção:** Configuração do usuário para ler a variável da aplicação (`DB_USER = techstore_app`).
* **Justificativa:** Aplicações devem operar com o nível mínimo de permissões necessário para a sua função.

### 8. Sintaxe Incorreta de Interpolação de Strings
* **Local:** `src/database.js`
* **Problema:** Uso do operador `$(...)` no lugar da sintaxe padrão do ES6 `${...}` no `console.log`.
* **Risco:** Exibição literal do texto sem a substituição das variáveis, dificultando a depuração.
* **Correção:** Correção da sintaxe de interpolação para `${connection.database}`.
* **Justificativa:** Permite a geração correta de logs de diagnóstico em ambiente de desenvolvimento.

### 9. Exposição de Infraestrutura Interna (Information Disclosure)
* **Local:** `src/app.js` (Endpoint `/health`)
* **Problema:** O endpoint de health check retorna o atributo `database.host`.
* **Risco:** Fornecimento de dados de mapeamento de rede interna para usuários externos e atacantes.
* **Correção:** Remoção do campo `database.host` da resposta do JSON.
* **Justificativa:** Endpoints públicos de monitoramento não devem expor detalhes de infraestrutura.

### 10. Validação Pública Insegura de Segredos
* **Local:** `src/app.js` (Endpoint `/config-check`)
* **Problema:** Teste de presença de segredos utilizando identificadores arbitrários em código.
* **Risco:** Exposição da existência e nomenclatura interna das chaves do sistema.
* **Correção:** Refatoração da rota para validar apenas a presença booleana das variáveis de ambiente tratadas.
* **Justificativa:** A validação de configurações deve ser mantida restrita a contextos administrativos e sanitizada.

### 11. Ausência de Tratamento de Erros de Inicialização
* **Local:** `src/app.js` e `src/database.js`
* **Problema:** A aplicação não trata falhas de conexão ou ausência de variáveis obrigatórias na inicialização.
* **Risco:** Comportamentos indeterminados e *downtime* silencioso.
* **Correção:** Implementação de checagem prévia das variáveis obrigatórias e encerramento seguro do processo caso falhem.
* **Justificativa:** Falhar rapidamente (*Fail-Fast*) evita que a aplicação opere em estado inconsistente ou vulnerável.

### 12. Arquivo `.env` Contendo Segredos Reais
* **Local:** `.env`
* **Problema:** Arquivo local preenchido com senhas e tokens reais.
* **Risco:** Exposição de senhas de desenvolvimento e tokens quando manipulado incorretamente.
* **Correção:** Higienização e restrição do seu uso apenas para ambientes locais não versionados.
* **Justificativa:** Arquivos `.env` devem ser tratados como confidenciais e mantidos fora do controle de versão.

### 13. Versionamento do Arquivo `.env` no Git
* **Local:** `.env` (Rastreamento do Git)
* **Problema:** O arquivo `.env` foi commitado e enviado ao repositório remoto.
* **Risco:** Qualquer membro do time ou usuário público ganha acesso imediato a todas as variáveis de ambiente.
* **Correção:** Remoção do arquivo do controle de versão (`git rm --cached .env` / exclusão no GitHub).
* **Justificativa:** Segredos nunca devem residir na árvore de versionamento.

### 14. Ausência de Bloqueio do `.env` no `.gitignore`
* **Local:** `.gitignore`
* **Problema:** O arquivo `.gitignore` original omitia a regra para o arquivo `.env`.
* **Risco:** Novos commits continuarão enviando alterações no `.env` para o repositório remoto.
* **Correção:** Adição da regra `.env` e `.env.*` no `.gitignore`.
* **Justificativa:** Automatiza a prevenção contra vazamento acidental de configurações locais.

### 15. Regras Incompletas no `.gitignore` para Arquivos Sensíveis
* **Local:** `.gitignore`
* **Problema:** Falta de regras para ignorar arquivos de credenciais (`config/credentials.json`) e chaves privadas (`*.pem`, `*.key`).
* **Risco:** Envio inadvertido de certificados digitais ou arquivos auxiliares de segredos.
* **Correção:** Atualização abrangente das regras do `.gitignore`.
* **Justificativa:** Define uma política defensiva de controle de versão.

### 16. Falta do Arquivo de Modelo `.env.example`
* **Local:** Raiz do Projeto
* **Problema:** O projeto não continha um modelo documentando as variáveis necessárias para a execução.
* **Risco:** Desenvolvedores tendem a criar arquivos `.env` sem padronização ou reintroduzir dados sensíveis no código.
* **Correção:** Criação do arquivo `.env.example` contendo apenas as chaves sem valores reais.
* **Justificativa:** Documenta o contrato de variáveis exigido pela aplicação sem expor credenciais.

### 17. Credenciais do Banco Hardcoded no Docker Compose
* **Local:** `docker-compose.yml`
* **Problema:** Gravação direta de senhas (`MYSQL_ROOT_PASSWORD`, `MYSQL_PASSWORD`) no arquivo do Compose.
* **Risco:** Vazamento de credenciais da infraestrutura de containers via repositório.
* **Correção:** Interpolação das variáveis utilizando a sintaxe `${VARIAVEL}`.
* **Justificativa:** O Compose deve carregar os dados sensíveis do ambiente onde está sendo executado.

### 18. Exposição Insegura da Porta do Banco no Host
* **Local:** `docker-compose.yml`
* **Problema:** Mapeamento da porta do MySQL (`3306:3306`) para fora da rede virtual do Docker.
* **Risco:** Exposição da interface do banco de dados para redes públicas ou locais, permitindo ataques diretos.
* **Correção:** Remoção da seção `ports` do serviço `database`.
* **Justificativa:** O banco de dados precisa se comunicar apenas com a aplicação dentro da rede interna do Docker.

### 19. Declaração Duplicada e Conflitante de Variável no Compose
* **Local:** `docker-compose.yml`
* **Problema:** A chave `MYSQL_ROOT_PASSWORD` declarada duas vezes com valores diferentes (`TechstoreDB@123` e `RootTechstoreDB@123`).
* **Risco:** Comportamento indeterminado na criação da imagem do banco e falhas de autenticação.
* **Correção:** Consolidação em uma única declaração referenciando `${DB_ROOT_PASSWORD}`.
* **Justificativa:** Elimina ambiguidades de inicialização dos containers.

### 20. Montagem Insegura de Volume Raiz no Container
* **Local:** `docker-compose.yml`
* **Problema:** Mapeamento do diretório completo da máquina host para o container (`- .:/app`).
* **Risco:** Exposição indesejada de arquivos do host, logs ou segredos locais para dentro do container em execução.
* **Correção:** Ajuste do escopo de montagem e utilização de `Dockerfile` para cópia estática do código em produção.
* **Justificativa:** Restringe o acesso do container apenas aos arquivos estritamente necessários para sua execução.
