// Sistema de Autenticação

// Login
if (document.getElementById('loginForm')) {
    document.getElementById('loginForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const errorMessage = document.getElementById('errorMessage');
        
        try {
            const { data, error } = await supabase.auth.signInWithPassword({
                email,
                password
            });
            
            if (error) throw error;
            
            window.location.href = 'index.html';
        } catch (error) {
            errorMessage.textContent = error.message;
            errorMessage.classList.add('show');
            setTimeout(() => errorMessage.classList.remove('show'), 5000);
        }
    });
}

// Cadastro
if (document.getElementById('registerForm')) {
    document.getElementById('registerForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const username = document.getElementById('username').value;
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const errorMessage = document.getElementById('errorMessage');
        const successMessage = document.getElementById('successMessage');
        
        try {
            // Criar usuário
            const { data: authData, error: authError } = await supabase.auth.signUp({
                email,
                password
            });
            
            if (authError) throw authError;
            
            // Criar perfil do usuário
            const { error: profileError } = await supabase
                .from('users')
                .insert([
                    {
                        id: authData.user.id,
                        username: username,
                        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(username)}&background=FF006E&color=fff&size=120`,
                        bio: 'Novo no MozTok! 🎬'
                    }
                ]);
            
            if (profileError) throw profileError;
            
            successMessage.textContent = 'Conta criada com sucesso! Redirecionando...';
            successMessage.classList.add('show');
            
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 2000);
            
        } catch (error) {
            errorMessage.textContent = error.message;
            errorMessage.classList.add('show');
            setTimeout(() => errorMessage.classList.remove('show'), 5000);
        }
    });
}

// Logout
document.addEventListener('DOMContentLoaded', () => {
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            await supabase.auth.signOut();
            window.location.href = 'login.html';
        });
    }
});

// Verificar autenticação ao carregar páginas protegidas
if (!window.location.pathname.includes('login') && !window.location.pathname.includes('register')) {
    supabase.auth.getUser().then(({ data: { user } }) => {
        if (!user) {
            window.location.href = 'login.html';
        }
    });
}
