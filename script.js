



async function loadLeaderboard(gameFilter) {
    const tbody = document.getElementById('leaderboard-body');
    if (!tbody) return;
    
    tbody.innerHTML = '<tr><td colspan="4" style="text-align: center;">Загрузка...</td></tr>';
    
    try {
        const { collection, query, orderBy, limit, where, getDocs } = await import(
            'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js'
        );
        
        // Собираем запрос
        let q;
        
        if (gameFilter) {
            // С фильтром по игре
            q = query(
                collection(window.db, 'scores'),
                where('gameTitle', '==', gameFilter),
                orderBy('score', 'desc'),
                limit(10)
            );
        } else {
            // Без фильтра
            q = query(
                collection(window.db, 'scores'),
                orderBy('score', 'desc'),
                limit(10)
            );
        }
        
        const querySnapshot = await getDocs(q);
        
        const scores = [];
        querySnapshot.forEach(function(doc) {
            scores.push(doc.data());
        });
        
        console.log('🏆 Загружено рекордов:', scores.length);
        
        renderLeaderboard(scores);
        
    } catch (error) {
        console.error('❌ Ошибка загрузки лидерборда:', error);
        
        // Если нужен индекс — показываем ссылку
        if (error.message && error.message.includes('index')) {
            tbody.innerHTML = `
                <tr><td colspan="4" style="text-align: center; color: #e74c3c;">
                    ⚠️ Требуется создать индекс в Firestore.<br>
                    Проверь консоль (F12) и перейди по ссылке.
                </td></tr>
            `;
        } else {
            tbody.innerHTML = `
                <tr><td colspan="4" style="text-align: center; color: #e74c3c;">
                    ❌ Ошибка загрузки: ${error.message}
                </td></tr>
            `;
        }
    }
}

// ==========================================
// ОТРИСОВКА ТАБЛИЦЫ
// ==========================================

function renderLeaderboard(scores) {
    const tbody = document.getElementById('leaderboard-body');
    
    if (scores.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align: center;">Пока нет рекордов</td></tr>';
        return;
    }
    
    // Медали для топ-3
    const medals = ['🥇', '🥈', '🥉'];
    
    tbody.innerHTML = '';
    
    scores.forEach(function(score, index) {
        const tr = document.createElement('tr');
        
        const place = index < 3 ? medals[index] + ' ' + (index + 1) : index + 1;
        
        tr.innerHTML = `
            <td><strong>${place}</strong></td>
            <td>${score.playerName}</td>
            <td><strong>${score.score.toLocaleString()}</strong></td>
            <td>${score.gameTitle}</td>
        `;
        
        tbody.appendChild(tr);
    });
}

// ==========================================
// ДОБАВЛЕНИЕ НОВОГО РЕКОРДА
// ==========================================

document.addEventListener('DOMContentLoaded', function() {
    
    const scoreForm = document.getElementById('score-form');
    
    if (scoreForm) {
        scoreForm.addEventListener('submit', async function(event) {
            event.preventDefault();
            
            const playerName = document.getElementById('player-name').value.trim();
            const score = parseInt(document.getElementById('player-score').value);
            const gameTitle = document.getElementById('game-title').value;
            
            if (!playerName || isNaN(score) || !gameTitle) {
                alert('❌ Заполните все поля!');
                return;
            }
            
            try {
                const { collection, addDoc } = await import(
                    'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js'
                );
                
                await addDoc(collection(window.db, 'scores'), {
                    playerName: playerName,
                    score: score,
                    gameTitle: gameTitle,
                    createdAt: new Date()
                });
                
                console.log('✅ Рекорд добавлен!');
                alert('✅ Рекорд успешно добавлен!');
                
                scoreForm.reset();
                
                // Обновляем таблицу
                const filter = document.getElementById('leaderboard-game-filter').value;
                loadLeaderboard(filter);
                
            } catch (error) {
                console.error('❌ Ошибка:', error);
                alert('❌ Ошибка: ' + error.message);
            }
        });
    }
    
    // Фильтр по игре
    const gameFilter = document.getElementById('leaderboard-game-filter');
    if (gameFilter) {
        gameFilter.addEventListener('change', function() {
            loadLeaderboard(this.value);
        });
    }
    
    // Загружаем лидерборд при старте
    setTimeout(function() {
        if (window.firebaseReady) {
            loadLeaderboard('');
        } else {
            setTimeout(arguments.callee, 100);
        }
    }, 500);
});



// =============================================
// ЛАБОРАТОРНАЯ №8: Аутентификация (модальное окно)
// =============================================

document.addEventListener('DOMContentLoaded', function() {
    
    // ==========================================
    // ЭЛЕМЕНТЫ
    // ==========================================
    
    const loginBtn = document.getElementById('login-btn');
    const authModal = document.getElementById('auth-modal');
    const modalClose = document.getElementById('modal-close');
    const userMenu = document.getElementById('user-menu');
    

    
    // ==========================================
    // РЕГИСТРАЦИЯ
    // ==========================================
    
    const registerForm = document.getElementById('register-form');
    if (registerForm) {
        registerForm.addEventListener('submit', async function(event) {
            event.preventDefault();
            
            const name = document.getElementById('register-name').value.trim();
            const email = document.getElementById('register-email').value.trim();
            const password = document.getElementById('register-password').value;
            
            try {
                const { createUserWithEmailAndPassword, updateProfile } = await import(
                    'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js'
                );
                
                const userCredential = await createUserWithEmailAndPassword(
                    window.auth, email, password
                );
                
                await updateProfile(userCredential.user, {
                    displayName: name
                });
                
                console.log('✅ Регистрация успешна:', userCredential.user.email);
                alert('✅ Вы успешно зарегистрированы!');
                
            } catch (error) {
                console.error('❌ Ошибка регистрации:', error);
                handleAuthError(error);
            }
        });
    }
    
    // ==========================================
    // ВХОД
    // ==========================================
    
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async function(event) {
            event.preventDefault();
            
            const email = document.getElementById('login-email').value.trim();
            const password = document.getElementById('login-password').value;
            
            try {
                const { signInWithEmailAndPassword } = await import(
                    'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js'
                );
                
                const userCredential = await signInWithEmailAndPassword(
                    window.auth, email, password
                );
                
                console.log('✅ Вход выполнен:', userCredential.user.email);
                alert('✅ Вы успешно вошли!');

                
            } catch (error) {
                console.error('❌ Ошибка входа:', error);
                handleAuthError(error);
            }
        });
    }
    
    // ==========================================
    // ВЫХОД
    // ==========================================
    
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async function() {
            try {
                const { signOut } = await import(
                    'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js'
                );
                
                await signOut(window.auth);
                console.log('✅ Выход выполнен');
                alert('Вы вышли из аккаунта');
                
            } catch (error) {
                console.error('❌ Ошибка выхода:', error);
            }
        });
    }
    
    // ==========================================
    // ОТСЛЕЖИВАНИЕ СОСТОЯНИЯ
    // ==========================================
    
    waitForAuthForModal();
    
});

// ==========================================
// ОЖИДАНИЕ FIREBASE AUTH
// ==========================================

function waitForAuthForModal() {
    if (window.firebaseReady && window.auth) {
        trackAuthStateForModal();
    } else {
        setTimeout(waitForAuthForModal, 100);
    }
}

// ==========================================
// ОТСЛЕЖИВАНИЕ ВХОДА/ВЫХОДА
// ==========================================

async function trackAuthStateForModal() {
    const { onAuthStateChanged } = await import(
        'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js'
    );
    
    onAuthStateChanged(window.auth, function(user) {
        const loginBtn = document.getElementById('login-btn');
        const userMenu = document.getElementById('user-menu');
        const addGameWrapper = document.getElementById('add-game-wrapper');
        
        if (user) {
            // Пользователь вошёл
            console.log('👤 Пользователь авторизован:', user.email);
            
            loginBtn.style.display = 'none';
            userMenu.style.display = 'flex';
            
            document.getElementById('user-display-name').textContent = 
                user.displayName || user.email.split('@')[0];
            
            // Показываем форму добавления игры
            if (addGameWrapper) {
                addGameWrapper.style.display = 'block';
            }
            
        } else {
            // Пользователь вышел
            console.log('👤 Пользователь не авторизован');
            
            loginBtn.style.display = 'block';
            userMenu.style.display = 'none';
            
            // Скрываем форму добавления игры
            if (addGameWrapper) {
                addGameWrapper.style.display = 'none';
            }
        }
    });
}

// ==========================================
// ОБРАБОТКА ОШИБОК
// ==========================================

function handleAuthError(error) {
    switch (error.code) {
        case 'auth/email-already-in-use':
            alert('❌ Этот email уже используется');
            break;
        case 'auth/invalid-email':
            alert('❌ Неверный формат email');
            break;
        case 'auth/weak-password':
            alert('❌ Пароль слишком простой (мин. 6 символов)');
            break;
        case 'auth/user-not-found':
            alert('❌ Пользователь не найден');
            break;
        case 'auth/wrong-password':
            alert('❌ Неверный пароль');
            break;
        case 'auth/invalid-credential':
            alert('❌ Неверный email или пароль');
            break;
        default:
            alert('❌ Ошибка: ' + error.message);
    }
}
