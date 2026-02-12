// Configuração do Supabase
// IMPORTANTE: Substitua com suas credenciais do Supabase
// Obtenha em: https://supabase.com/dashboard/project/SEU_PROJETO/settings/api

const SUPABASE_URL = 'https://SEU_PROJETO.supabase.co';
const SUPABASE_ANON_KEY = 'SUA_CHAVE_ANONIMA_AQUI';

// Inicializar cliente Supabase
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Bucket de storage para vídeos
const VIDEO_BUCKET = 'videos';

// Helper para verificar se usuário está logado
async function checkAuth() {
    const { data: { user } } = await supabase.auth.getUser();
    return user;
}

// Helper para redirecionar se não estiver logado
async function requireAuth() {
    const user = await checkAuth();
    if (!user && !window.location.pathname.includes('login') && !window.location.pathname.includes('register')) {
        window.location.href = 'login.html';
        return null;
    }
    return user;
}

// Helper para formatar data
function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 7) {
        return date.toLocaleDateString('pt-BR');
    } else if (days > 0) {
        return `${days}d atrás`;
    } else if (hours > 0) {
        return `${hours}h atrás`;
    } else if (minutes > 0) {
        return `${minutes}min atrás`;
    } else {
        return 'Agora';
    }
}

// Helper para formatar números grandes
function formatNumber(num) {
    if (num >= 1000000) {
        return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
}
