/**
 * Soul Mend - 主应用逻辑
 * 处理路由、全局状态和页面加载
 */

const App = (function () {
    const routes = {
        '/': 'home',
        '/worship': 'worship',
        '/confession': 'confession',
        '/wish': 'wish',
        '/scripture': 'scripture',
        '/profile': 'profile'
    };

    let currentPage = null;

    /**
     * 初始化应用
     */
    async function init() {
        try {
            console.log('Soul Mend initializing...');

            // 绑定全局事件
            bindGlobalEvents();

            // 初始化路由 (先监听，防止后续异步操作阻塞导致无法响应)
            window.addEventListener('hashchange', handleRoute);

            // 初始化子模块
            try {
                await Storage.init();
                await User.init();
            } catch (e) {
                console.error('Storage/User init failed:', e);
                showToast('数据存储初始化失败，部分功能可能受限', 'error');
            }

            try {
                Audio.init();
                Particles.init();
                Particles.start();
                Particles.createFallingEffect('lotus', 15);
            } catch (e) {
                console.warn('Visual/Audio init failed:', e);
            }

            // 更新UI状态
            updateUserUI();
            checkTheme();

            // 处理初始路由
            handleRoute();

        } catch (error) {
            console.error('App init fatal error:', error);
        }
    }

    /**
     * 处理路由跳转
     */
    async function handleRoute() {
        const hash = window.location.hash.slice(1) || '/';
        const pageName = routes[hash] || 'home';

        // 如果已经在该页面，不重复加载
        if (currentPage === pageName) return;

        // 显示加载动画
        const appContainer = document.getElementById('app-container');
        appContainer.innerHTML = `
      <div class="flex items-center justify-center p-xl" style="height: 60vh;">
        <div class="loader-lotus">🌸</div>
      </div>
    `;

        try {
            // 加载页面内容
            const response = await fetch(`pages/${pageName}.html`);
            if (!response.ok) throw new Error('页面加载失败');

            const html = await response.text();
            appContainer.innerHTML = html;

            // 关键修复：手动执行注入HTML中的script标签
            executeScripts(appContainer);

            // 更新导航状态
            document.querySelectorAll('.nav-link').forEach(link => {
                link.classList.toggle('active', link.getAttribute('href') === `#${hash}`);
            });

            // 移动端菜单高亮
            document.querySelectorAll('.nav-mobile-link').forEach(link => {
                link.classList.toggle('active', link.getAttribute('href') === `#${hash}`);
            });

            // 底部导航栏高亮
            document.querySelectorAll('.bottom-nav-item').forEach(link => {
                link.classList.toggle('active', link.getAttribute('href') === `#${hash}`);
            });

            // 页面进入动画
            const pageElement = appContainer.querySelector('.page');
            if (pageElement) {
                pageElement.classList.add('animate-fade-in-up');
            }

            // 页面特定初始化 (稍微延迟)
            setTimeout(() => {
                const initFunc = window[`init${capitalize(pageName)}`];
                if (typeof initFunc === 'function') {
                    try {
                        initFunc();
                    } catch (e) {
                        console.error(`Page init error (${pageName}):`, e);
                    }
                }
            }, 50);

            currentPage = pageName;
            window.scrollTo(0, 0);

        } catch (error) {
            console.error('路由错误:', error);
            appContainer.innerHTML = `
        <div class="text-center p-xl">
          <h2>⚠️</h2>
          <p>页面暂时无法访问</p>
          <a href="#/" class="btn btn-primary mt-md">返回首页</a>
        </div>
      `;
        }
    }

    /**
     * 手动执行容器内的Script
     */
    function executeScripts(container) {
        const scripts = container.querySelectorAll('script');
        Array.from(scripts).forEach(oldScript => {
            const newScript = document.createElement('script');
            Array.from(oldScript.attributes).forEach(attr => newScript.setAttribute(attr.name, attr.value));
            newScript.appendChild(document.createTextNode(oldScript.innerHTML));
            oldScript.parentNode.replaceChild(newScript, oldScript);
        });
    }

    /**
     * 绑定全局事件
     */
    function bindGlobalEvents() {
        // 移动端菜单切换
        const menuToggle = document.getElementById('menu-toggle');
        const mobileMenu = document.getElementById('mobile-menu');

        if (menuToggle && mobileMenu) {
            menuToggle.addEventListener('click', () => {
                menuToggle.classList.toggle('active');
                mobileMenu.classList.toggle('active');
            });

            // 点击菜单项后关闭
            mobileMenu.querySelectorAll('a').forEach(link => {
                link.addEventListener('click', () => {
                    menuToggle.classList.remove('active');
                    mobileMenu.classList.remove('active');
                });
            });
        }

        // 登录按钮
        document.getElementById('login-btn').addEventListener('click', () => {
            showLoginModal();
        });

        // 登出
        document.getElementById('logout-btn').addEventListener('click', () => {
            User.logout();
            updateUserUI();
            showToast('已安全退出', 'success');
            if (currentPage === 'profile') {
                window.location.hash = '#/';
            }
        });

        // 主题切换
        document.getElementById('theme-toggle').addEventListener('click', toggleTheme);

        // 成就解锁监听
        window.addEventListener('achievementUnlocked', (e) => {
            showToast(`解锁成就: ${e.detail.name} - ${e.detail.desc}`, 'merit');
            Audio.play('success');
            Particles.createCelebration(window.innerWidth / 2, window.innerHeight / 2);
        });

        // 全局点击音效
        document.addEventListener('click', (e) => {
            if (e.target.closest('button') || e.target.closest('a') || e.target.closest('.interactive')) {
                Audio.playClick();
            }
        });

        // 用户登录表单处理
        const loginForm = document.getElementById('login-form');
        if (loginForm) {
            loginForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const formData = new FormData(loginForm);
                const name = formData.get('dharmaName');
                const pass = formData.get('password');
                const isRegister = formData.get('isRegister') === 'true';

                try {
                    if (isRegister) {
                        await User.register(name, pass);
                        showToast(`欢迎加入，${name}师兄`, 'success');
                    } else {
                        await User.login(name, pass);
                        showToast('欢迎回来', 'success');
                    }
                    closeModal('login-modal');
                    updateUserUI();
                } catch (err) {
                    showToast(err.message, 'error');
                }
            });
        }

        // 切换登录/注册模式
        const toggleAuthMode = document.getElementById('toggle-auth-mode');
        if (toggleAuthMode) {
            toggleAuthMode.addEventListener('click', (e) => {
                e.preventDefault();
                const form = document.getElementById('login-form');
                const title = document.getElementById('auth-modal-title');
                const btn = form.querySelector('button[type="submit"]');
                const isRegisterInput = form.querySelector('input[name="isRegister"]');
                const isReg = isRegisterInput.value === 'true';

                isRegisterInput.value = !isReg;
                title.textContent = !isReg ? '注册法号' : '登录验证';
                btn.textContent = !isReg ? '加入修行' : '开始修行';
                toggleAuthMode.textContent = !isReg ? '已有账号？直接登录' : '还没有账号？去注册';
            });
        }

        // 模态框关闭
        document.querySelectorAll('.modal-close, .modal-overlay').forEach(el => {
            el.addEventListener('click', (e) => {
                if (e.target === el) {
                    const modal = el.closest('.modal-overlay');
                    if (modal) modal.classList.remove('active');
                }
            });
        });
    }

    /**
     * 检查和设置主题
     */
    function checkTheme() {
        const isNight = localStorage.getItem('theme') === 'night';
        document.documentElement.setAttribute('data-theme', isNight ? 'night' : 'day');
        updateThemeIcon(isNight);
    }

    /**
     * 切换主题
     */
    function toggleTheme() {
        const doc = document.documentElement;
        const isNight = doc.getAttribute('data-theme') === 'night';
        const newTheme = isNight ? 'day' : 'night';

        doc.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        updateThemeIcon(!isNight);

        // 播放音效
        Audio.playClick();
    }

    function updateThemeIcon(isNight) {
        const icon = document.querySelector('#theme-toggle');
        if (icon) {
            icon.textContent = isNight ? '☀️' : '🌙';
        }
    }

    /**
     * 更新用户UI显示
     */
    function updateUserUI() {
        const user = User.getCurrentUser();
        const loginBtn = document.getElementById('login-btn');
        const userInfo = document.getElementById('user-info');
        const userAvatar = document.getElementById('user-avatar');
        const userMerit = document.getElementById('user-merit');

        if (user) {
            loginBtn.classList.add('hidden');
            userInfo.classList.remove('hidden');
            if (userAvatar) userAvatar.textContent = user.avatar;
            if (userMerit) userMerit.textContent = user.merit;
        } else {
            loginBtn.classList.remove('hidden');
            userInfo.classList.add('hidden');
        }
    }

    /**
     * 显示登录模态框
     */
    function showLoginModal() {
        const modal = document.getElementById('login-modal');
        if (modal) modal.classList.add('active');
    }

    /**
     * 关闭模态框
     */
    function closeModal(id) {
        const modal = document.getElementById(id);
        if (modal) modal.classList.remove('active');
    }

    /**
     * 显示全局提示
     */
    function showToast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');

        const icons = {
            success: '🙏',
            error: '⚠️',
            merit: '✨',
            info: '💡'
        };

        toast.className = `toast toast-${type}`;
        toast.innerHTML = `
      <span class="text-xl">${icons[type]}</span>
      <span>${message}</span>
    `;

        container.appendChild(toast);

        // 动画结束后移除
        setTimeout(() => {
            toast.remove();
        }, 3000);
    }

    /**
     * 辅助工具：首字母大写
     */
    function capitalize(str) {
        return str.charAt(0).toUpperCase() + str.slice(1);
    }

    // 公开接口
    return {
        init,
        showToast,
        updateUserUI
    };
})();

// 启动应用
document.addEventListener('DOMContentLoaded', App.init);
