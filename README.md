# 🎬 MOZTOK - Guia Completo de Instalação

## 📋 ÍNDICE
1. [Visão Geral](#visão-geral)
2. [Requisitos](#requisitos)
3. [Configuração do Supabase](#configuração-do-supabase)
4. [Configuração do Projeto](#configuração-do-projeto)
5. [Deploy](#deploy)
6. [Funcionalidades](#funcionalidades)
7. [Troubleshooting](#troubleshooting)

---

## 🎯 VISÃO GERAL

MozTok é uma plataforma de vídeos curtos estilo TikTok construída com:
- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Backend**: Supabase (PostgreSQL, Auth, Storage, Realtime)
- **Features**: Upload de vídeos, likes, comentários, perfis, feed infinito

---

## 💻 REQUISITOS

### Obrigatórios:
- ✅ Conta no Supabase (gratuita): https://supabase.com
- ✅ Navegador moderno (Chrome, Firefox, Safari, Edge)
- ✅ Editor de código (VS Code recomendado)

### Opcionais:
- 📱 Servidor web local (Live Server, XAMPP, etc.)
- 🚀 Hospedagem (Netlify, Vercel, GitHub Pages)

---

## 🔧 CONFIGURAÇÃO DO SUPABASE

### PASSO 1: Criar Projeto
1. Acesse https://supabase.com
2. Clique em "New Project"
3. Preencha:
   - **Nome**: MozTok
   - **Senha do banco**: (crie uma senha forte)
   - **Região**: Escolha a mais próxima (ex: South America)
4. Aguarde a criação (1-2 minutos)

### PASSO 2: Configurar Banco de Dados
1. No dashboard, vá em **SQL Editor**
2. Clique em **New Query**
3. Cole todo o conteúdo do arquivo `database-setup.sql`
4. Clique em **RUN** (ou pressione Ctrl/Cmd + Enter)
5. Aguarde a mensagem de sucesso ✅

### PASSO 3: Criar Bucket de Storage
1. Vá em **Storage** no menu lateral
2. Clique em **New Bucket**
3. Configure:
   - **Nome**: `videos`
   - **Public bucket**: ✅ MARQUE ESTA OPÇÃO
   - **Allowed MIME types**: `video/*`
4. Clique em **Create Bucket**

### PASSO 4: Configurar Políticas do Storage
1. Clique no bucket `videos` que você criou
2. Vá na aba **Policies**
3. Clique em **New Policy**
4. Selecione **Custom Policy**
5. Cole estas políticas:

**Política de SELECT (permitir visualização):**
```sql
CREATE POLICY "Todos podem ver vídeos"
ON storage.objects FOR SELECT
USING (bucket_id = 'videos');
```

**Política de INSERT (permitir upload):**
```sql
CREATE POLICY "Usuários autenticados podem fazer upload"
ON storage.objects FOR INSERT
WITH CHECK (
    bucket_id = 'videos' 
    AND auth.role() = 'authenticated'
);
```

**Política de DELETE (permitir deletar próprios vídeos):**
```sql
CREATE POLICY "Usuários podem deletar seus próprios vídeos"
ON storage.objects FOR DELETE
USING (
    bucket_id = 'videos' 
    AND auth.uid()::text = (storage.foldername(name))[1]
);
```

### PASSO 5: Obter Credenciais
1. Vá em **Project Settings** (ícone de engrenagem)
2. Clique em **API**
3. Copie e salve:
   - **Project URL** (ex: https://xxxxx.supabase.co)
   - **anon public key** (chave longa começando com "eyJ...")

---

## ⚙️ CONFIGURAÇÃO DO PROJETO

### PASSO 1: Atualizar Credenciais
1. Abra o arquivo `js/config.js`
2. Substitua as credenciais:

```javascript
const SUPABASE_URL = 'https://SEU_PROJETO.supabase.co'; // Cole sua URL aqui
const SUPABASE_ANON_KEY = 'SUA_CHAVE_ANONIMA_AQUI'; // Cole sua chave aqui
```

### PASSO 2: Estrutura de Arquivos
Certifique-se de que a estrutura está assim:

```
moztok/
├── index.html           # Página principal (feed)
├── login.html           # Página de login
├── register.html        # Página de cadastro
├── upload.html          # Página de upload
├── profile.html         # Página de perfil
├── css/
│   └── style.css       # Estilos
├── js/
│   ├── config.js       # Configuração Supabase
│   ├── auth.js         # Sistema de autenticação
│   ├── feed.js         # Feed de vídeos
│   ├── upload.js       # Upload de vídeos
│   └── profile.js      # Perfil do usuário
└── database-setup.sql  # Script do banco
```

### PASSO 3: Testar Localmente
1. Abra o projeto no VS Code
2. Instale a extensão "Live Server"
3. Clique com botão direito em `login.html`
4. Selecione "Open with Live Server"
5. O navegador abrirá automaticamente

---

## 🚀 DEPLOY

### Opção 1: Netlify (Recomendado)
1. Acesse https://netlify.com
2. Arraste a pasta do projeto para o site
3. Aguarde o deploy
4. Seu site estará no ar em segundos!

### Opção 2: Vercel
1. Acesse https://vercel.com
2. Importe o projeto do GitHub ou arraste a pasta
3. Configure e faça deploy

### Opção 3: GitHub Pages
1. Crie um repositório no GitHub
2. Faça push dos arquivos
3. Vá em Settings > Pages
4. Selecione a branch `main`
5. Seu site estará em: `seu-usuario.github.io/moztok`

---

## ✨ FUNCIONALIDADES

### ✅ Autenticação
- [x] Cadastro de usuários
- [x] Login
- [x] Logout
- [x] Proteção de rotas

### ✅ Upload de Vídeos
- [x] Seleção de arquivo
- [x] Drag and drop
- [x] Preview antes de publicar
- [x] Validação de tipo e tamanho
- [x] Barra de progresso
- [x] Descrição opcional

### ✅ Feed de Vídeos
- [x] Scroll vertical estilo TikTok
- [x] Autoplay
- [x] Loop infinito
- [x] Snap scroll
- [x] Informações do usuário
- [x] Descrição do vídeo

### ✅ Interações
- [x] Curtir/descurtir
- [x] Contador de likes em tempo real
- [x] Comentários
- [x] Atualização de comentários em tempo real
- [x] Compartilhamento

### ✅ Perfil
- [x] Visualizar perfil
- [x] Editar username e bio
- [x] Avatar automático
- [x] Estatísticas (vídeos, seguidores, seguindo)
- [x] Grid de vídeos do usuário

### ✅ Sistema de Seguidores
- [x] Seguir/deixar de seguir
- [x] Contador de seguidores
- [x] Contador de seguindo

### ✅ Design
- [x] Responsivo (mobile e desktop)
- [x] Tema escuro
- [x] Animações suaves
- [x] Loading screens
- [x] Modais

---

## 🛠️ TROUBLESHOOTING

### ❌ Erro: "Invalid API key"
**Solução**: Verifique se copiou corretamente a `anon public key` do Supabase

### ❌ Erro: "Row Level Security"
**Solução**: Execute novamente o script `database-setup.sql` completo

### ❌ Erro: "Failed to upload video"
**Solução**: 
1. Verifique se criou o bucket `videos`
2. Certifique-se de que o bucket é público
3. Verifique as políticas de storage

### ❌ Vídeos não aparecem no feed
**Solução**: 
1. Verifique se há vídeos no banco (tabela `videos`)
2. Abra o console do navegador (F12) e veja erros
3. Verifique conexão com Supabase

### ❌ Upload falha silenciosamente
**Solução**:
1. Verifique tamanho do arquivo (máx 50MB)
2. Verifique formato do vídeo (MP4, WebM, MOV)
3. Verifique quota do plano gratuito do Supabase (500MB storage)

### ❌ Realtime não funciona
**Solução**:
1. Verifique se executou a seção 7 do SQL (CONFIGURAR REALTIME)
2. Recarregue a página
3. Verifique console do navegador

---

## 📊 LIMITES DO PLANO GRATUITO SUPABASE

- ✅ 500MB de storage
- ✅ 500MB de transferência de dados/mês
- ✅ 50.000 requisições ao banco/mês
- ✅ 2GB de largura de banda/mês
- ✅ Realtime ilimitado

---

## 🔐 SEGURANÇA

### ✅ Implementado:
- Row Level Security (RLS) em todas as tabelas
- Autenticação obrigatória para uploads
- Validação de tipos de arquivo
- Validação de tamanho
- Políticas de acesso granulares

### 🚧 Melhorias Futuras:
- Rate limiting
- Moderação de conteúdo
- Sistema de denúncia
- Verificação de email
- 2FA (autenticação de dois fatores)

---

## 🎨 CUSTOMIZAÇÃO

### Mudar Cores:
Edite as variáveis CSS em `css/style.css`:

```css
:root {
    --primary-color: #FF006E;     /* Cor principal */
    --secondary-color: #8338EC;   /* Cor secundária */
    --bg-dark: #000000;           /* Fundo escuro */
}
```

### Mudar Nome da Plataforma:
Substitua "MozTok" em todos os arquivos HTML

### Adicionar Logo:
1. Adicione imagem em uma pasta `/images`
2. Substitua `.logo` em cada HTML por: `<img src="images/logo.png">`

---

## 📱 RECURSOS AVANÇADOS (FUTURO)

- [ ] PWA (Progressive Web App)
- [ ] Notificações push
- [ ] Stories
- [ ] Lives
- [ ] Mensagens diretas
- [ ] Algoritmo de recomendação
- [ ] Hashtags e busca
- [ ] Duetos
- [ ] Filtros e efeitos
- [ ] Painel administrativo
- [ ] Analytics

---

## 🆘 SUPORTE

**Problemas?**
1. Verifique o console do navegador (F12)
2. Consulte documentação do Supabase: https://supabase.com/docs
3. Revise o arquivo `database-setup.sql`

**Melhorias?**
- Este é um projeto open-source
- Sinta-se livre para expandir e melhorar

---

## 📄 LICENÇA

MIT License - Use livremente para projetos pessoais e comerciais

---

## 🎉 PRONTO!

Sua plataforma MozTok está funcionando! 

**Próximos passos:**
1. Crie sua conta
2. Faça upload de seu primeiro vídeo
3. Compartilhe com amigos
4. Customize o design
5. Adicione novas funcionalidades

**Boa sorte com seu projeto! 🚀🎬**
