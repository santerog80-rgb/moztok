// Feed de Vídeos Estilo TikTok

let currentUser = null;
let currentVideoId = null;
let videos = [];
let currentIndex = 0;

// Inicializar feed
async function initFeed() {
    const loading = document.getElementById('loading');
    
    try {
        // Verificar usuário logado
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            window.location.href = 'login.html';
            return;
        }
        currentUser = user;
        
        // Carregar vídeos
        await loadVideos();
        
        // Setup scroll listener
        setupScrollListener();
        
        // Setup realtime subscriptions
        setupRealtime();
        
    } catch (error) {
        console.error('Erro ao inicializar feed:', error);
    } finally {
        loading.style.display = 'none';
    }
}

// Carregar vídeos do banco
async function loadVideos() {
    try {
        const { data, error } = await supabase
            .from('videos')
            .select(`
                *,
                users (username, avatar),
                likes (count)
            `)
            .order('created_at', { ascending: false })
            .limit(10);
        
        if (error) throw error;
        
        videos = data;
        renderVideos();
        
    } catch (error) {
        console.error('Erro ao carregar vídeos:', error);
    }
}

// Renderizar vídeos
function renderVideos() {
    const feed = document.getElementById('videoFeed');
    feed.innerHTML = '';
    
    videos.forEach((video, index) => {
        const container = createVideoElement(video, index);
        feed.appendChild(container);
    });
    
    // Iniciar primeiro vídeo
    if (videos.length > 0) {
        playVideo(0);
    }
}

// Criar elemento de vídeo
function createVideoElement(video, index) {
    const container = document.createElement('div');
    container.className = 'video-container';
    container.dataset.index = index;
    container.dataset.videoId = video.id;
    
    // Verificar se usuário já curtiu
    const isLiked = false; // Implementar verificação
    
    container.innerHTML = `
        <video 
            src="${video.video_url}" 
            loop 
            playsinline
            ${index === 0 ? 'autoplay' : ''}
        ></video>
        
        <div class="video-overlay">
            <div class="video-info">
                <div class="video-user">
                    <img src="${video.users?.avatar || 'https://ui-avatars.com/api/?name=User&background=FF006E&color=fff'}" 
                         alt="${video.users?.username}" 
                         class="user-avatar">
                    <span class="username">@${video.users?.username || 'Anônimo'}</span>
                </div>
                <p class="video-description">${video.description || ''}</p>
            </div>
        </div>
        
        <div class="video-actions">
            <button class="action-btn like-btn ${isLiked ? 'liked' : ''}" onclick="toggleLike('${video.id}')">
                ${isLiked ? '❤️' : '🤍'}
                <span class="action-count">${formatNumber(video.likes?.length || 0)}</span>
            </button>
            <button class="action-btn" onclick="openComments('${video.id}')">
                💬
                <span class="action-count">0</span>
            </button>
            <button class="action-btn" onclick="shareVideo('${video.id}')">
                📤
            </button>
        </div>
    `;
    
    return container;
}

// Play/Pause ao mudar vídeo
function setupScrollListener() {
    const feed = document.getElementById('videoFeed');
    let isScrolling = false;
    
    feed.addEventListener('scroll', () => {
        if (isScrolling) return;
        
        isScrolling = true;
        setTimeout(() => {
            const containers = document.querySelectorAll('.video-container');
            let closestIndex = 0;
            let minDistance = Infinity;
            
            containers.forEach((container, index) => {
                const rect = container.getBoundingClientRect();
                const distance = Math.abs(rect.top);
                
                if (distance < minDistance) {
                    minDistance = distance;
                    closestIndex = index;
                }
            });
            
            playVideo(closestIndex);
            isScrolling = false;
        }, 100);
    });
}

// Reproduzir vídeo específico
function playVideo(index) {
    const containers = document.querySelectorAll('.video-container');
    
    containers.forEach((container, i) => {
        const video = container.querySelector('video');
        if (i === index) {
            video.play().catch(err => console.log('Erro ao reproduzir:', err));
            currentIndex = index;
            currentVideoId = container.dataset.videoId;
        } else {
            video.pause();
        }
    });
}

// Toggle Like
async function toggleLike(videoId) {
    try {
        // Verificar se já curtiu
        const { data: existingLike } = await supabase
            .from('likes')
            .select('*')
            .eq('video_id', videoId)
            .eq('user_id', currentUser.id)
            .single();
        
        if (existingLike) {
            // Remover like
            await supabase
                .from('likes')
                .delete()
                .eq('id', existingLike.id);
        } else {
            // Adicionar like
            await supabase
                .from('likes')
                .insert([
                    {
                        video_id: videoId,
                        user_id: currentUser.id
                    }
                ]);
        }
        
        // Atualizar UI
        await updateLikeCount(videoId);
        
    } catch (error) {
        console.error('Erro ao curtir:', error);
    }
}

// Atualizar contador de likes
async function updateLikeCount(videoId) {
    const { count } = await supabase
        .from('likes')
        .select('*', { count: 'exact', head: true })
        .eq('video_id', videoId);
    
    const container = document.querySelector(`[data-video-id="${videoId}"]`);
    if (container) {
        const countElement = container.querySelector('.like-btn .action-count');
        if (countElement) {
            countElement.textContent = formatNumber(count || 0);
        }
        
        // Toggle classe liked
        const { data } = await supabase
            .from('likes')
            .select('*')
            .eq('video_id', videoId)
            .eq('user_id', currentUser.id)
            .single();
        
        const likeBtn = container.querySelector('.like-btn');
        if (data) {
            likeBtn.classList.add('liked');
            likeBtn.innerHTML = `❤️<span class="action-count">${formatNumber(count || 0)}</span>`;
        } else {
            likeBtn.classList.remove('liked');
            likeBtn.innerHTML = `🤍<span class="action-count">${formatNumber(count || 0)}</span>`;
        }
    }
}

// Abrir modal de comentários
function openComments(videoId) {
    currentVideoId = videoId;
    const modal = document.getElementById('commentsModal');
    modal.classList.add('show');
    loadComments(videoId);
}

// Carregar comentários
async function loadComments(videoId) {
    try {
        const { data, error } = await supabase
            .from('comments')
            .select(`
                *,
                users (username, avatar)
            `)
            .eq('video_id', videoId)
            .order('created_at', { ascending: false });
        
        if (error) throw error;
        
        const commentsList = document.getElementById('commentsList');
        commentsList.innerHTML = '';
        
        if (data.length === 0) {
            commentsList.innerHTML = '<p style="text-align: center; color: #666;">Seja o primeiro a comentar!</p>';
            return;
        }
        
        data.forEach(comment => {
            const div = document.createElement('div');
            div.className = 'comment-item';
            div.innerHTML = `
                <img src="${comment.users?.avatar}" class="comment-avatar" />
                <div class="comment-content">
                    <div class="comment-username">@${comment.users?.username}</div>
                    <div class="comment-text">${comment.comment}</div>
                </div>
            `;
            commentsList.appendChild(div);
        });
        
    } catch (error) {
        console.error('Erro ao carregar comentários:', error);
    }
}

// Enviar comentário
async function sendComment() {
    const input = document.getElementById('commentInput');
    const comment = input.value.trim();
    
    if (!comment || !currentVideoId) return;
    
    try {
        const { error } = await supabase
            .from('comments')
            .insert([
                {
                    video_id: currentVideoId,
                    user_id: currentUser.id,
                    comment: comment
                }
            ]);
        
        if (error) throw error;
        
        input.value = '';
        loadComments(currentVideoId);
        
    } catch (error) {
        console.error('Erro ao enviar comentário:', error);
    }
}

// Compartilhar vídeo
function shareVideo(videoId) {
    const url = `${window.location.origin}/index.html?video=${videoId}`;
    
    if (navigator.share) {
        navigator.share({
            title: 'Veja este vídeo no MozTok',
            url: url
        });
    } else {
        navigator.clipboard.writeText(url);
        alert('Link copiado para área de transferência!');
    }
}

// Setup Realtime para likes e comentários
function setupRealtime() {
    // Escutar novos likes
    supabase
        .channel('likes')
        .on('postgres_changes', 
            { event: '*', schema: 'public', table: 'likes' },
            (payload) => {
                if (payload.new.video_id) {
                    updateLikeCount(payload.new.video_id);
                }
            }
        )
        .subscribe();
    
    // Escutar novos comentários
    supabase
        .channel('comments')
        .on('postgres_changes',
            { event: 'INSERT', schema: 'public', table: 'comments' },
            (payload) => {
                if (payload.new.video_id === currentVideoId) {
                    loadComments(currentVideoId);
                }
            }
        )
        .subscribe();
}

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    initFeed();
    
    // Fechar modal
    document.querySelector('.close-modal')?.addEventListener('click', () => {
        document.getElementById('commentsModal').classList.remove('show');
    });
    
    // Enviar comentário
    document.getElementById('sendCommentBtn')?.addEventListener('click', sendComment);
    
    // Enter para enviar comentário
    document.getElementById('commentInput')?.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            sendComment();
        }
    });
});
