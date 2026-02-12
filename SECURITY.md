# 🔐 MOZTOK - Segurança e Melhores Práticas

## 📋 ÍNDICE
1. [Segurança do Supabase](#segurança-supabase)
2. [Validação de Dados](#validação)
3. [Rate Limiting](#rate-limiting)
4. [Moderação de Conteúdo](#moderação)
5. [Backup e Recuperação](#backup)
6. [Conformidade GDPR](#gdpr)
7. [Melhores Práticas](#melhores-práticas)

---

## 🛡️ SEGURANÇA DO SUPABASE

### 1. Nunca Expor Service Role Key

```javascript
// ❌ ERRADO - Nunca faça isso!
const supabase = createClient(url, SERVICE_ROLE_KEY);

// ✅ CORRETO - Use sempre anon key no frontend
const supabase = createClient(url, ANON_KEY);
```

### 2. Políticas RLS Avançadas

```sql
-- Política para prevenir spam de comentários
CREATE POLICY "Rate limit comentários"
ON comments FOR INSERT
WITH CHECK (
    auth.uid() = user_id
    AND (
        SELECT COUNT(*)
        FROM comments
        WHERE user_id = auth.uid()
        AND created_at > NOW() - INTERVAL '1 minute'
    ) < 5
);

-- Política para prevenir edição de vídeos após 24h
CREATE POLICY "Editar vídeo dentro de 24h"
ON videos FOR UPDATE
USING (
    auth.uid() = user_id
    AND created_at > NOW() - INTERVAL '24 hours'
);
```

### 3. Sanitização de URLs

```javascript
// Validar URL de vídeo
function isValidVideoUrl(url) {
    try {
        const urlObj = new URL(url);
        // Aceitar apenas URLs do Supabase
        return urlObj.hostname.includes('supabase.co');
    } catch {
        return false;
    }
}
```

---

## ✅ VALIDAÇÃO DE DADOS

### 1. Validação Frontend

```javascript
// Validar descrição
function validateDescription(text) {
    if (!text || text.length === 0) return true;
    if (text.length > 500) {
        alert('Descrição muito longa (máx. 500 caracteres)');
        return false;
    }
    
    // Remover scripts maliciosos
    const cleanText = text.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
    return cleanText;
}

// Validar username
function validateUsername(username) {
    const regex = /^[a-zA-Z0-9_]{3,20}$/;
    if (!regex.test(username)) {
        alert('Username deve ter 3-20 caracteres (letras, números, _)');
        return false;
    }
    return true;
}

// Validar email
function validateEmail(email) {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
}
```

### 2. Validação Backend (Database Constraints)

```sql
-- Adicionar constraints nas tabelas
ALTER TABLE users
ADD CONSTRAINT username_length CHECK (char_length(username) >= 3 AND char_length(username) <= 20),
ADD CONSTRAINT username_format CHECK (username ~ '^[a-zA-Z0-9_]+$');

ALTER TABLE videos
ADD CONSTRAINT description_length CHECK (char_length(description) <= 500);

ALTER TABLE comments
ADD CONSTRAINT comment_length CHECK (char_length(comment) >= 1 AND char_length(comment) <= 500);
```

---

## ⏱️ RATE LIMITING

### 1. Rate Limit no Frontend

```javascript
// Debounce de ações
const rateLimiter = {
    actions: new Map(),
    
    canPerform(action, limitMs = 1000) {
        const lastTime = this.actions.get(action);
        const now = Date.now();
        
        if (lastTime && now - lastTime < limitMs) {
            return false;
        }
        
        this.actions.set(action, now);
        return true;
    }
};

// Uso:
async function likeVideo(videoId) {
    if (!rateLimiter.canPerform('like', 1000)) {
        alert('Calma! Aguarde um segundo.');
        return;
    }
    
    // Lógica de like
}
```

### 2. Rate Limit no Banco (PostgreSQL Function)

```sql
-- Função para verificar rate limit
CREATE OR REPLACE FUNCTION check_rate_limit(
    user_uuid UUID,
    action_type TEXT,
    max_actions INTEGER,
    time_window INTERVAL
) RETURNS BOOLEAN AS $$
DECLARE
    action_count INTEGER;
BEGIN
    -- Criar tabela de rate limit se não existir
    CREATE TABLE IF NOT EXISTS rate_limits (
        user_id UUID,
        action TEXT,
        timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
    
    -- Contar ações recentes
    SELECT COUNT(*) INTO action_count
    FROM rate_limits
    WHERE user_id = user_uuid
    AND action = action_type
    AND timestamp > NOW() - time_window;
    
    -- Se excedeu o limite, retornar false
    IF action_count >= max_actions THEN
        RETURN FALSE;
    END IF;
    
    -- Registrar ação
    INSERT INTO rate_limits (user_id, action) VALUES (user_uuid, action_type);
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- Usar em política RLS
CREATE POLICY "Rate limit de upload"
ON videos FOR INSERT
WITH CHECK (
    auth.uid() = user_id
    AND check_rate_limit(auth.uid(), 'video_upload', 10, INTERVAL '1 hour')
);
```

---

## 🚨 MODERAÇÃO DE CONTEÚDO

### 1. Sistema de Denúncia

```sql
-- Criar tabela de denúncias
CREATE TABLE reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reporter_id UUID REFERENCES users(id),
    video_id UUID REFERENCES videos(id),
    reason TEXT NOT NULL,
    status TEXT DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_reports_status ON reports(status);
```

```javascript
// Função para denunciar vídeo
async function reportVideo(videoId, reason) {
    if (!reason || reason.length < 10) {
        alert('Por favor, descreva o motivo da denúncia');
        return;
    }
    
    try {
        await supabase
            .from('reports')
            .insert([{
                reporter_id: currentUser.id,
                video_id: videoId,
                reason: reason
            }]);
        
        alert('Denúncia enviada. Obrigado!');
    } catch (error) {
        console.error('Erro ao denunciar:', error);
    }
}
```

### 2. Filtro de Palavras Proibidas

```javascript
// Lista de palavras proibidas (exemplo básico)
const badWords = ['palavra1', 'palavra2', 'palavra3'];

function containsBadWords(text) {
    const lowerText = text.toLowerCase();
    return badWords.some(word => lowerText.includes(word));
}

function filterContent(text) {
    if (containsBadWords(text)) {
        alert('Conteúdo inapropriado detectado');
        return null;
    }
    return text;
}
```

### 3. Auto-moderação com IA (Opcional)

```javascript
// Usar API de moderação de conteúdo
async function moderateContent(text) {
    try {
        // Exemplo com Perspective API (Google)
        const response = await fetch('https://commentanalyzer.googleapis.com/v1alpha1/comments:analyze?key=YOUR_API_KEY', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                comment: { text: text },
                languages: ['pt'],
                requestedAttributes: {
                    TOXICITY: {},
                    SEVERE_TOXICITY: {}
                }
            })
        });
        
        const data = await response.json();
        const toxicity = data.attributeScores.TOXICITY.summaryScore.value;
        
        return toxicity < 0.7; // Retorna true se aceitável
    } catch (error) {
        console.error('Erro na moderação:', error);
        return true; // Em caso de erro, permitir
    }
}
```

---

## 💾 BACKUP E RECUPERAÇÃO

### 1. Backup Automático do Supabase

O Supabase faz backup automático, mas você pode exportar:

```sql
-- Exportar dados para JSON
COPY (
    SELECT json_agg(row_to_json(t))
    FROM (
        SELECT * FROM videos
    ) t
) TO '/path/to/backup/videos.json';
```

### 2. Script de Backup Manual

```javascript
// Script Node.js para backup
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

async function backupData() {
    const supabase = createClient(URL, SERVICE_KEY);
    
    // Backup de vídeos
    const { data: videos } = await supabase
        .from('videos')
        .select('*');
    
    fs.writeFileSync(
        `backup-videos-${Date.now()}.json`,
        JSON.stringify(videos, null, 2)
    );
    
    // Backup de usuários
    const { data: users } = await supabase
        .from('users')
        .select('*');
    
    fs.writeFileSync(
        `backup-users-${Date.now()}.json`,
        JSON.stringify(users, null, 2)
    );
    
    console.log('Backup concluído!');
}

backupData();
```

---

## 🇪🇺 CONFORMIDADE GDPR

### 1. Política de Privacidade

Crie arquivo `privacy.html`:

```html
<!DOCTYPE html>
<html>
<head>
    <title>Política de Privacidade - MozTok</title>
</head>
<body>
    <h1>Política de Privacidade</h1>
    
    <h2>1. Dados Coletados</h2>
    <p>Coletamos: email, username, vídeos, comentários, likes.</p>
    
    <h2>2. Uso dos Dados</h2>
    <p>Usamos seus dados apenas para funcionalidade da plataforma.</p>
    
    <h2>3. Seus Direitos</h2>
    <p>Você pode solicitar exclusão de seus dados a qualquer momento.</p>
    
    <h2>4. Contato</h2>
    <p>Email: privacy@moztok.com</p>
</body>
</html>
```

### 2. Exportar Dados do Usuário

```javascript
// Permitir usuário exportar seus dados
async function exportUserData(userId) {
    const { data: user } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();
    
    const { data: videos } = await supabase
        .from('videos')
        .select('*')
        .eq('user_id', userId);
    
    const { data: comments } = await supabase
        .from('comments')
        .select('*')
        .eq('user_id', userId);
    
    const exportData = {
        user,
        videos,
        comments,
        exportDate: new Date().toISOString()
    };
    
    // Download como JSON
    const blob = new Blob([JSON.stringify(exportData, null, 2)], {
        type: 'application/json'
    });
    
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meus-dados-moztok-${Date.now()}.json`;
    a.click();
}
```

### 3. Deletar Conta

```javascript
// Permitir usuário deletar conta
async function deleteAccount(userId) {
    const confirmed = confirm(
        'Tem certeza? Esta ação é irreversível e todos os seus dados serão deletados.'
    );
    
    if (!confirmed) return;
    
    try {
        // Deletar vídeos do storage
        const { data: videos } = await supabase
            .from('videos')
            .select('video_url')
            .eq('user_id', userId);
        
        for (const video of videos) {
            const path = video.video_url.split('/').pop();
            await supabase.storage
                .from('videos')
                .remove([path]);
        }
        
        // Deletar dados do banco (cascade deleta relacionamentos)
        await supabase
            .from('users')
            .delete()
            .eq('id', userId);
        
        // Deletar conta de autenticação
        await supabase.auth.admin.deleteUser(userId);
        
        alert('Conta deletada com sucesso');
        window.location.href = 'login.html';
        
    } catch (error) {
        console.error('Erro ao deletar conta:', error);
        alert('Erro ao deletar conta: ' + error.message);
    }
}
```

---

## 📚 MELHORES PRÁTICAS

### 1. Tratamento de Erros

```javascript
// Wrapper para funções assíncronas
async function safeExecute(fn, errorMessage = 'Algo deu errado') {
    try {
        return await fn();
    } catch (error) {
        console.error(errorMessage, error);
        alert(errorMessage);
        
        // Enviar erro para sistema de logging
        logError(error, errorMessage);
        
        return null;
    }
}

// Sistema de logging
function logError(error, context) {
    // Enviar para Sentry, LogRocket, etc.
    console.error('Error:', {
        message: error.message,
        context,
        timestamp: new Date().toISOString(),
        user: currentUser?.id
    });
}

// Uso:
const videos = await safeExecute(
    () => supabase.from('videos').select('*'),
    'Erro ao carregar vídeos'
);
```

### 2. Loading States

```javascript
// Gerenciador de loading
const loadingManager = {
    show(element) {
        element.disabled = true;
        element.dataset.originalText = element.textContent;
        element.textContent = 'Carregando...';
    },
    
    hide(element) {
        element.disabled = false;
        element.textContent = element.dataset.originalText;
    }
};

// Uso:
async function uploadVideo() {
    const btn = document.getElementById('uploadBtn');
    loadingManager.show(btn);
    
    try {
        // Lógica de upload
    } finally {
        loadingManager.hide(btn);
    }
}
```

### 3. Validação de Sessão

```javascript
// Verificar sessão periodicamente
setInterval(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
        alert('Sessão expirada. Faça login novamente.');
        window.location.href = 'login.html';
    }
}, 60000); // A cada 1 minuto
```

### 4. Otimização de Queries

```javascript
// ❌ Evitar múltiplas queries
const user = await supabase.from('users').select('*').eq('id', userId).single();
const videos = await supabase.from('videos').select('*').eq('user_id', userId);
const likes = await supabase.from('likes').select('*').eq('user_id', userId);

// ✅ Usar joins e selects aninhados
const { data } = await supabase
    .from('users')
    .select(`
        *,
        videos (*),
        likes (*)
    `)
    .eq('id', userId)
    .single();
```

### 5. Testes

```javascript
// Testes unitários básicos
function testValidateUsername() {
    console.assert(validateUsername('user123') === true, 'Username válido');
    console.assert(validateUsername('ab') === false, 'Username muito curto');
    console.assert(validateUsername('user@123') === false, 'Username com caracteres inválidos');
    console.log('✅ Testes de username passaram');
}

function testValidateEmail() {
    console.assert(validateEmail('user@example.com') === true, 'Email válido');
    console.assert(validateEmail('invalid-email') === false, 'Email inválido');
    console.log('✅ Testes de email passaram');
}

// Executar testes
testValidateUsername();
testValidateEmail();
```

---

## 🚀 CHECKLIST DE SEGURANÇA

Antes de lançar em produção, verifique:

- [ ] RLS ativado em todas as tabelas
- [ ] Políticas de storage configuradas
- [ ] Validação de dados frontend e backend
- [ ] Rate limiting implementado
- [ ] Sistema de denúncia funcionando
- [ ] Backup automático configurado
- [ ] Política de privacidade disponível
- [ ] Exportação de dados implementada
- [ ] Deletar conta implementado
- [ ] HTTPS ativado (automático no Netlify/Vercel)
- [ ] Variáveis de ambiente protegidas
- [ ] Logs de erro configurados
- [ ] Testes básicos realizados
- [ ] Moderação de conteúdo ativa

---

## 🆘 INCIDENTES DE SEGURANÇA

Se descobrir uma vulnerabilidade:

1. **NÃO** exponha publicamente
2. Corrija imediatamente
3. Notifique usuários afetados
4. Documente o incidente
5. Aprenda e melhore

---

## 📖 RECURSOS ADICIONAIS

- [Supabase Security Best Practices](https://supabase.com/docs/guides/auth/row-level-security)
- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [GDPR Compliance](https://gdpr.eu/)
- [Web Security Academy](https://portswigger.net/web-security)

---

## ✅ CONCLUSÃO

Segurança não é uma feature, é um requisito fundamental.

**Lembre-se:**
- Sempre validar input do usuário
- Nunca confiar apenas no frontend
- Usar RLS em todas as tabelas
- Fazer backups regulares
- Monitorar atividades suspeitas
- Manter bibliotecas atualizadas
- Educar usuários sobre segurança

**Sua plataforma está pronta para o mundo real! 🎉**
