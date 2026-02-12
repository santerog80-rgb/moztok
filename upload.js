// Sistema de Upload de Vídeos

let selectedFile = null;
let currentUser = null;

// Inicializar página de upload
document.addEventListener('DOMContentLoaded', async () => {
    // Verificar autenticação
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
        window.location.href = 'login.html';
        return;
    }
    currentUser = user;
    
    setupUploadArea();
});

// Configurar área de upload
function setupUploadArea() {
    const uploadArea = document.getElementById('uploadArea');
    const videoFile = document.getElementById('videoFile');
    const videoPreview = document.getElementById('videoPreview');
    const uploadBtn = document.getElementById('uploadBtn');
    
    // Click para selecionar arquivo
    uploadArea.addEventListener('click', () => {
        videoFile.click();
    });
    
    // Drag and drop
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.style.borderColor = 'var(--primary-color)';
    });
    
    uploadArea.addEventListener('dragleave', () => {
        uploadArea.style.borderColor = 'var(--border-color)';
    });
    
    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.style.borderColor = 'var(--border-color)';
        
        const file = e.dataTransfer.files[0];
        if (file && file.type.startsWith('video/')) {
            handleFileSelect(file);
        } else {
            showMessage('Por favor, selecione um arquivo de vídeo válido.', 'error');
        }
    });
    
    // Seleção de arquivo
    videoFile.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            handleFileSelect(file);
        }
    });
    
    // Botão de upload
    uploadBtn.addEventListener('click', uploadVideo);
}

// Processar arquivo selecionado
function handleFileSelect(file) {
    // Validar tipo
    if (!file.type.startsWith('video/')) {
        showMessage('Por favor, selecione um arquivo de vídeo.', 'error');
        return;
    }
    
    // Validar tamanho (máx 50MB)
    const maxSize = 50 * 1024 * 1024; // 50MB
    if (file.size > maxSize) {
        showMessage('O vídeo deve ter no máximo 50MB.', 'error');
        return;
    }
    
    selectedFile = file;
    
    // Mostrar preview
    const videoPreview = document.getElementById('videoPreview');
    const uploadPlaceholder = document.querySelector('.upload-placeholder');
    
    videoPreview.src = URL.createObjectURL(file);
    videoPreview.style.display = 'block';
    uploadPlaceholder.style.display = 'none';
    
    // Habilitar botão
    document.getElementById('uploadBtn').disabled = false;
    
    showMessage('Vídeo selecionado! Adicione uma descrição e clique em Publicar.', 'success');
}

// Fazer upload do vídeo
async function uploadVideo() {
    if (!selectedFile) {
        showMessage('Selecione um vídeo primeiro.', 'error');
        return;
    }
    
    const description = document.getElementById('description').value.trim();
    const uploadBtn = document.getElementById('uploadBtn');
    const uploadProgress = document.getElementById('uploadProgress');
    const progressFill = document.getElementById('progressFill');
    const progressText = document.getElementById('progressText');
    
    try {
        // Desabilitar botão
        uploadBtn.disabled = true;
        uploadBtn.textContent = 'Publicando...';
        uploadProgress.style.display = 'block';
        
        // Gerar nome único para o arquivo
        const fileExt = selectedFile.name.split('.').pop();
        const fileName = `${currentUser.id}_${Date.now()}.${fileExt}`;
        const filePath = `public/${fileName}`;
        
        // Simular progresso (Supabase não fornece progresso real)
        let progress = 0;
        const progressInterval = setInterval(() => {
            progress += 10;
            if (progress <= 90) {
                progressFill.style.width = progress + '%';
                progressText.textContent = `Carregando... ${progress}%`;
            }
        }, 200);
        
        // Upload para Supabase Storage
        const { data: uploadData, error: uploadError } = await supabase.storage
            .from(VIDEO_BUCKET)
            .upload(filePath, selectedFile, {
                cacheControl: '3600',
                upsert: false
            });
        
        clearInterval(progressInterval);
        
        if (uploadError) throw uploadError;
        
        progressFill.style.width = '95%';
        progressText.textContent = 'Processando...';
        
        // Obter URL pública
        const { data: { publicUrl } } = supabase.storage
            .from(VIDEO_BUCKET)
            .getPublicUrl(filePath);
        
        // Salvar no banco de dados
        const { error: dbError } = await supabase
            .from('videos')
            .insert([
                {
                    user_id: currentUser.id,
                    video_url: publicUrl,
                    description: description || 'Sem descrição'
                }
            ]);
        
        if (dbError) throw dbError;
        
        // Completar progresso
        progressFill.style.width = '100%';
        progressText.textContent = 'Publicado com sucesso!';
        
        showMessage('Vídeo publicado com sucesso! Redirecionando...', 'success');
        
        // Redirecionar para feed
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 2000);
        
    } catch (error) {
        console.error('Erro ao fazer upload:', error);
        showMessage('Erro ao publicar vídeo: ' + error.message, 'error');
        uploadBtn.disabled = false;
        uploadBtn.textContent = 'Publicar';
        uploadProgress.style.display = 'none';
    }
}

// Mostrar mensagens
function showMessage(message, type) {
    const messageDiv = document.getElementById('uploadMessage');
    messageDiv.textContent = message;
    messageDiv.className = 'upload-message ' + type;
    messageDiv.style.display = 'block';
    
    if (type === 'success') {
        messageDiv.style.background = 'rgba(0, 255, 0, 0.1)';
        messageDiv.style.color = '#44ff44';
        messageDiv.style.border = '1px solid rgba(0, 255, 0, 0.3)';
    } else {
        messageDiv.style.background = 'rgba(255, 0, 0, 0.1)';
        messageDiv.style.color = '#ff4444';
        messageDiv.style.border = '1px solid rgba(255, 0, 0, 0.3)';
    }
    
    setTimeout(() => {
        messageDiv.style.display = 'none';
    }, 5000);
}
