// Sistema de Perfil de Usuário

let currentUser = null;
let userProfile = null;

// Inicializar página de perfil
document.addEventListener('DOMContentLoaded', async () => {
    // Verificar autenticação
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
        window.location.href = 'login.html';
        return;
    }
    currentUser = user;
    
    await loadProfile();
    await loadUserVideos();
    setupEditProfile();
});

// Carregar perfil do usuário
async function loadProfile() {
    try {
        // Buscar dados do perfil
        const { data: profile, error } = await supabase
            .from('users')
            .select('*')
            .eq('id', currentUser.id)
            .single();
        
        if (error) throw error;
        
        userProfile = profile;
        
        // Atualizar UI
        document.getElementById('profileUsername').textContent = profile.username || 'Usuário';
        document.getElementById('profileBio').textContent = profile.bio || 'Sem bio';
        
        if (profile.avatar) {
            document.getElementById('avatarImg').src = profile.avatar;
        }
        
        // Carregar estatísticas
        await loadStats();
        
    } catch (error) {
        console.error('Erro ao carregar perfil:', error);
    }
}

// Carregar estatísticas
async function loadStats() {
    try {
        // Contar vídeos
        const { count: videosCount } = await supabase
            .from('videos')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', currentUser.id);
        
        document.getElementById('videosCount').textContent = videosCount || 0;
        
        // Contar seguidores
        const { count: followersCount } = await supabase
            .from('followers')
            .select('*', { count: 'exact', head: true })
            .eq('following_id', currentUser.id);
        
        document.getElementById('followersCount').textContent = followersCount || 0;
        
        // Contar seguindo
        const { count: followingCount } = await supabase
            .from('followers')
            .select('*', { count: 'exact', head: true })
            .eq('follower_id', currentUser.id);
        
        document.getElementById('followingCount').textContent = followingCount || 0;
        
    } catch (error) {
        console.error('Erro ao carregar estatísticas:', error);
    }
}

// Carregar vídeos do usuário
async function loadUserVideos() {
    try {
        const { data: videos, error } = await supabase
            .from('videos')
            .select(`
                *,
                likes (count)
            `)
            .eq('user_id', currentUser.id)
            .order('created_at', { ascending: false });
        
        if (error) throw error;
        
        const videoGrid = document.getElementById('userVideos');
        videoGrid.innerHTML = '';
        
        if (videos.length === 0) {
            videoGrid.innerHTML = '<p style="text-align: center; color: #666; grid-column: 1/-1;">Você ainda não publicou nenhum vídeo.</p>';
            return;
        }
        
        videos.forEach(video => {
            const item = document.createElement('div');
            item.className = 'video-grid-item';
            item.onclick = () => openVideo(video.id);
            
            item.innerHTML = `
                <video src="${video.video_url}" muted></video>
                <div style="position: absolute; bottom: 10px; left: 10px; color: white; font-size: 14px;">
                    ❤️ ${video.likes?.length || 0}
                </div>
            `;
            
            videoGrid.appendChild(item);
        });
        
    } catch (error) {
        console.error('Erro ao carregar vídeos:', error);
    }
}

// Abrir vídeo específico
function openVideo(videoId) {
    window.location.href = `index.html?video=${videoId}`;
}

// Configurar edição de perfil
function setupEditProfile() {
    const editBtn = document.getElementById('editProfileBtn');
    const modal = document.getElementById('editModal');
    const closeBtn = modal.querySelector('.close-modal');
    const form = document.getElementById('editProfileForm');
    
    // Abrir modal
    editBtn.addEventListener('click', () => {
        document.getElementById('editUsername').value = userProfile.username || '';
        document.getElementById('editBio').value = userProfile.bio || '';
        modal.classList.add('show');
    });
    
    // Fechar modal
    closeBtn.addEventListener('click', () => {
        modal.classList.remove('show');
    });
    
    // Salvar alterações
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const newUsername = document.getElementById('editUsername').value.trim();
        const newBio = document.getElementById('editBio').value.trim();
        
        try {
            const { error } = await supabase
                .from('users')
                .update({
                    username: newUsername,
                    bio: newBio
                })
                .eq('id', currentUser.id);
            
            if (error) throw error;
            
            // Atualizar UI
            document.getElementById('profileUsername').textContent = newUsername;
            document.getElementById('profileBio').textContent = newBio;
            
            modal.classList.remove('show');
            alert('Perfil atualizado com sucesso!');
            
        } catch (error) {
            console.error('Erro ao atualizar perfil:', error);
            alert('Erro ao atualizar perfil: ' + error.message);
        }
    });
}
