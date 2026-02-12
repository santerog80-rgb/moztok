# 🚀 MOZTOK - Recursos Avançados e Melhorias

## 📋 ÍNDICE
1. [Sistema de Seguidores](#sistema-de-seguidores)
2. [Algoritmo de Recomendação](#algoritmo-de-recomendação)
3. [Compressão de Vídeos](#compressão-de-vídeos)
4. [PWA - Progressive Web App](#pwa)
5. [Sistema de Notificações](#notificações)
6. [Painel Administrativo](#painel-admin)
7. [Analytics](#analytics)
8. [Sistema de Hashtags](#hashtags)
9. [Otimizações de Performance](#performance)

---

## 👥 SISTEMA DE SEGUIDORES

### Adicionar Botão de Seguir no Feed

Adicione em `js/feed.js`:

```javascript
// Adicionar botão de seguir
async function toggleFollow(userId) {
    try {
        const { data: existing } = await supabase
            .from('followers')
            .select('*')
            .eq('follower_id', currentUser.id)
            .eq('following_id', userId)
            .single();
        
        if (existing) {
            // Deixar de seguir
            await supabase
                .from('followers')
                .delete()
                .eq('id', existing.id);
        } else {
            // Seguir
            await supabase
                .from('followers')
                .insert([{
                    follower_id: currentUser.id,
                    following_id: userId
                }]);
        }
        
        // Atualizar UI
        loadVideos();
    } catch (error) {
        console.error('Erro:', error);
    }
}
```

Adicione o botão no HTML do vídeo:
```html
<button class="action-btn follow-btn" onclick="toggleFollow('${video.user_id}')">
    ➕
</button>
```

---

## 🎯 ALGORITMO DE RECOMENDAÇÃO

### Algoritmo Básico de Recomendação

Crie arquivo `js/recommendation.js`:

```javascript
// Algoritmo simples de recomendação
async function getRecommendedVideos(userId, limit = 10) {
    try {
        // 1. Pegar usuários que o user segue
        const { data: following } = await supabase
            .from('followers')
            .select('following_id')
            .eq('follower_id', userId);
        
        const followingIds = following.map(f => f.following_id);
        
        // 2. Pegar vídeos de quem ele segue
        const { data: followingVideos } = await supabase
            .from('videos')
            .select(`
                *,
                users (username, avatar),
                likes (count)
            `)
            .in('user_id', followingIds)
            .order('created_at', { ascending: false })
            .limit(limit / 2);
        
        // 3. Pegar vídeos populares (muitos likes)
        const { data: popularVideos } = await supabase
            .from('videos')
            .select(`
                *,
                users (username, avatar),
                likes (count)
            `)
            .order('likes(count)', { ascending: false })
            .limit(limit / 2);
        
        // 4. Misturar e remover duplicatas
        const allVideos = [...followingVideos, ...popularVideos];
        const uniqueVideos = Array.from(
            new Map(allVideos.map(v => [v.id, v])).values()
        );
        
        // 5. Randomizar um pouco para variedade
        return shuffleArray(uniqueVideos).slice(0, limit);
        
    } catch (error) {
        console.error('Erro na recomendação:', error);
        return [];
    }
}

function shuffleArray(array) {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
}
```

---

## 🎬 COMPRESSÃO DE VÍDEOS

### Comprimir Vídeos Antes do Upload

Adicione em `js/upload.js`:

```javascript
// Instale: npm install browser-image-compression

async function compressVideo(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        
        reader.onload = async (e) => {
            const blob = new Blob([e.target.result], { type: file.type });
            
            // Criar elemento de vídeo para obter dimensões
            const video = document.createElement('video');
            video.src = URL.createObjectURL(blob);
            
            await new Promise(resolve => {
                video.onloadedmetadata = resolve;
            });
            
            // Criar canvas para compressão
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            
            // Reduzir para 720p se maior
            const maxWidth = 720;
            const scale = maxWidth / video.videoWidth;
            canvas.width = maxWidth;
            canvas.height = video.videoHeight * scale;
            
            // Desenhar frame
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            
            canvas.toBlob(
                (compressedBlob) => {
                    resolve(new File([compressedBlob], file.name, {
                        type: file.type
                    }));
                },
                file.type,
                0.7 // Qualidade 70%
            );
        };
        
        reader.onerror = reject;
        reader.readAsArrayBuffer(file);
    });
}
```

---

## 📱 PWA - PROGRESSIVE WEB APP

### Criar manifest.json

```json
{
  "name": "MozTok",
  "short_name": "MozTok",
  "description": "Plataforma de vídeos curtos",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#000000",
  "theme_color": "#FF006E",
  "orientation": "portrait",
  "icons": [
    {
      "src": "/images/icon-192.png",
      "sizes": "192x192",
      "type": "image/png"
    },
    {
      "src": "/images/icon-512.png",
      "sizes": "512x512",
      "type": "image/png"
    }
  ]
}
```

### Criar Service Worker

Crie `sw.js`:

```javascript
const CACHE_NAME = 'moztok-v1';
const urlsToCache = [
  '/',
  '/index.html',
  '/css/style.css',
  '/js/config.js',
  '/js/auth.js',
  '/js/feed.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(urlsToCache))
  );
});

self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => response || fetch(event.request))
  );
});
```

Registrar em `index.html`:
```javascript
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js');
}
```

---

## 🔔 SISTEMA DE NOTIFICAÇÕES

### Push Notifications

Adicione em `js/notifications.js`:

```javascript
// Pedir permissão para notificações
async function requestNotificationPermission() {
    if ('Notification' in window) {
        const permission = await Notification.requestPermission();
        return permission === 'granted';
    }
    return false;
}

// Enviar notificação local
function sendNotification(title, body, icon) {
    if (Notification.permission === 'granted') {
        new Notification(title, {
            body: body,
            icon: icon || '/images/icon-192.png',
            badge: '/images/badge.png'
        });
    }
}

// Notificar novo like
async function notifyNewLike(videoId, likerId) {
    const { data: liker } = await supabase
        .from('users')
        .select('username')
        .eq('id', likerId)
        .single();
    
    sendNotification(
        'Novo like!',
        `${liker.username} curtiu seu vídeo`,
        liker.avatar
    );
}

// Notificar novo seguidor
async function notifyNewFollower(followerId) {
    const { data: follower } = await supabase
        .from('users')
        .select('username, avatar')
        .eq('id', followerId)
        .single();
    
    sendNotification(
        'Novo seguidor!',
        `${follower.username} começou a te seguir`,
        follower.avatar
    );
}
```

---

## 👨‍💼 PAINEL ADMINISTRATIVO

### Criar admin.html

```html
<!DOCTYPE html>
<html lang="pt">
<head>
    <meta charset="UTF-8">
    <title>Admin - MozTok</title>
    <link rel="stylesheet" href="css/style.css">
</head>
<body>
    <div class="admin-container">
        <h1>Painel Administrativo</h1>
        
        <div class="admin-stats">
            <div class="stat-card">
                <h3>Total de Usuários</h3>
                <p id="totalUsers">0</p>
            </div>
            <div class="stat-card">
                <h3>Total de Vídeos</h3>
                <p id="totalVideos">0</p>
            </div>
            <div class="stat-card">
                <h3>Total de Likes</h3>
                <p id="totalLikes">0</p>
            </div>
        </div>
        
        <div class="admin-section">
            <h2>Vídeos Recentes</h2>
            <div id="recentVideos"></div>
        </div>
        
        <div class="admin-section">
            <h2>Usuários Ativos</h2>
            <div id="activeUsers"></div>
        </div>
    </div>
    
    <script src="js/admin.js"></script>
</body>
</html>
```

### Criar js/admin.js

```javascript
// Verificar se é admin (adicione campo is_admin na tabela users)
async function checkAdmin() {
    const { data: { user } } = await supabase.auth.getUser();
    const { data: profile } = await supabase
        .from('users')
        .select('is_admin')
        .eq('id', user.id)
        .single();
    
    if (!profile?.is_admin) {
        window.location.href = 'index.html';
    }
}

// Carregar estatísticas
async function loadStats() {
    const { count: users } = await supabase
        .from('users')
        .select('*', { count: 'exact', head: true });
    
    const { count: videos } = await supabase
        .from('videos')
        .select('*', { count: 'exact', head: true });
    
    const { count: likes } = await supabase
        .from('likes')
        .select('*', { count: 'exact', head: true });
    
    document.getElementById('totalUsers').textContent = users;
    document.getElementById('totalVideos').textContent = videos;
    document.getElementById('totalLikes').textContent = likes;
}

// Deletar vídeo
async function deleteVideo(videoId) {
    if (confirm('Tem certeza que deseja deletar este vídeo?')) {
        await supabase
            .from('videos')
            .delete()
            .eq('id', videoId);
        
        loadRecentVideos();
    }
}

// Banir usuário
async function banUser(userId) {
    if (confirm('Tem certeza que deseja banir este usuário?')) {
        await supabase
            .from('users')
            .update({ is_banned: true })
            .eq('id', userId);
        
        loadActiveUsers();
    }
}

checkAdmin();
loadStats();
```

---

## 📊 ANALYTICS

### Rastreamento de Eventos

```javascript
// Sistema simples de analytics
async function trackEvent(eventType, metadata = {}) {
    await supabase
        .from('analytics')
        .insert([{
            user_id: currentUser.id,
            event_type: eventType,
            metadata: metadata,
            timestamp: new Date().toISOString()
        }]);
}

// Exemplos de uso:
trackEvent('video_view', { video_id: videoId });
trackEvent('video_like', { video_id: videoId });
trackEvent('video_share', { video_id: videoId });
trackEvent('profile_visit', { profile_id: userId });
```

Criar tabela no SQL:
```sql
CREATE TABLE analytics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    event_type TEXT NOT NULL,
    metadata JSONB,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

---

## #️⃣ SISTEMA DE HASHTAGS

### Adicionar Hashtags aos Vídeos

```sql
-- Criar tabela de hashtags
CREATE TABLE hashtags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT UNIQUE NOT NULL,
    count INTEGER DEFAULT 0
);

-- Tabela de relação vídeo-hashtag
CREATE TABLE video_hashtags (
    video_id UUID REFERENCES videos(id) ON DELETE CASCADE,
    hashtag_id UUID REFERENCES hashtags(id) ON DELETE CASCADE,
    PRIMARY KEY (video_id, hashtag_id)
);
```

```javascript
// Extrair hashtags da descrição
function extractHashtags(text) {
    const regex = /#(\w+)/g;
    return [...text.matchAll(regex)].map(match => match[1].toLowerCase());
}

// Salvar hashtags ao publicar vídeo
async function saveVideoWithHashtags(videoData, description) {
    // Salvar vídeo
    const { data: video } = await supabase
        .from('videos')
        .insert([videoData])
        .select()
        .single();
    
    // Extrair e salvar hashtags
    const hashtags = extractHashtags(description);
    
    for (const tag of hashtags) {
        // Inserir ou atualizar hashtag
        const { data: hashtag } = await supabase
            .from('hashtags')
            .upsert({ name: tag })
            .select()
            .single();
        
        // Relacionar vídeo com hashtag
        await supabase
            .from('video_hashtags')
            .insert([{
                video_id: video.id,
                hashtag_id: hashtag.id
            }]);
    }
}
```

---

## ⚡ OTIMIZAÇÕES DE PERFORMANCE

### 1. Lazy Loading de Vídeos

```javascript
// Carregar vídeos sob demanda
const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            const video = entry.target;
            const src = video.dataset.src;
            if (src) {
                video.src = src;
                video.load();
                delete video.dataset.src;
            }
        }
    });
}, { threshold: 0.5 });

// Aplicar ao renderizar
document.querySelectorAll('video[data-src]').forEach(video => {
    observer.observe(video);
});
```

### 2. Preload de Próximos Vídeos

```javascript
// Precarregar próximo vídeo
function preloadNextVideo(currentIndex) {
    const nextIndex = currentIndex + 1;
    const videos = document.querySelectorAll('.video-container video');
    
    if (videos[nextIndex]) {
        const nextVideo = videos[nextIndex];
        if (!nextVideo.src && nextVideo.dataset.src) {
            nextVideo.src = nextVideo.dataset.src;
            nextVideo.load();
        }
    }
}
```

### 3. Debounce de Eventos

```javascript
// Debounce para scroll
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

const handleScroll = debounce(() => {
    // Lógica de scroll
}, 100);
```

### 4. Cache de Dados

```javascript
// Cache simples em memória
const cache = new Map();

async function getCachedData(key, fetcher, ttl = 60000) {
    const cached = cache.get(key);
    
    if (cached && Date.now() - cached.timestamp < ttl) {
        return cached.data;
    }
    
    const data = await fetcher();
    cache.set(key, { data, timestamp: Date.now() });
    return data;
}

// Uso:
const users = await getCachedData('users', () => 
    supabase.from('users').select('*')
);
```

---

## 🎉 PRÓXIMOS PASSOS

Com essas melhorias, sua plataforma estará no nível de apps profissionais!

**Sugestões de implementação:**
1. Comece com PWA (mais fácil)
2. Adicione sistema de seguidores
3. Implemente algoritmo de recomendação
4. Adicione notificações
5. Crie painel admin
6. Otimize performance
7. Adicione hashtags e busca

**Lembre-se:** Teste cada feature antes de adicionar a próxima!

Boa sorte! 🚀
