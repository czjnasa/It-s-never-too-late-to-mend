/**
 * Soul Mend - 用户系统模块
 * 管理用户注册、登录、个人信息
 */

const User = (function () {
    let currentUser = null;

    // 预设头像
    const AVATARS = [
        '🪷', '🧘', '☸️', '🕉️', '📿', '🙏', '🌸', '🌙', '⭐', '🌿'
    ];

    // 成就徽章
    const ACHIEVEMENTS = {
        first_light: { name: '初照', desc: '第一次点亮心灯', icon: '🕯️' },
        first_incense: { name: '初香', desc: '第一次上香', icon: '🪔' },
        first_confession: { name: '初悔', desc: '写下第一份忏悔', icon: '📜' },
        first_wish: { name: '初愿', desc: '放飞第一盏孔明灯', icon: '🏮' },
        merit_100: { name: '积善', desc: '累计100功德', icon: '✨' },
        merit_1000: { name: '行德', desc: '累计1000功德', icon: '🌟' },
        streak_7: { name: '七日精进', desc: '连续签到7天', icon: '🔥' },
        streak_30: { name: '月满功圆', desc: '连续签到30天', icon: '🌕' },
        reader: { name: '经藏', desc: '阅读10篇经文', icon: '📖' }
    };

    /**
     * 初始化用户系统
     */
    async function init() {
        const savedUser = Storage.getLocal('currentUser');
        if (savedUser) {
            currentUser = savedUser;
            await checkStreak();
        }
        return currentUser;
    }

    /**
     * 注册新用户
     */
    async function register(dharmaName, password) {
        // 检查法号是否已存在
        const users = await Storage.getAll('users');
        const exists = users.find(u => u.dharmaName === dharmaName);
        if (exists) {
            throw new Error('此法号已被使用');
        }

        // 简单加密密码 (仅演示，生产环境应使用更安全的方式)
        const hashedPassword = btoa(password);

        const user = {
            dharmaName,
            password: hashedPassword,
            avatar: AVATARS[Math.floor(Math.random() * AVATARS.length)],
            merit: 0,
            streak: 0,
            lastCheckIn: null,
            achievements: [],
            createdAt: new Date().toISOString()
        };

        const id = await Storage.add('users', user);
        user.id = id;

        currentUser = user;
        Storage.setLocal('currentUser', user);

        return user;
    }

    /**
     * 登录
     */
    async function login(dharmaName, password) {
        const users = await Storage.getAll('users');
        const user = users.find(u => u.dharmaName === dharmaName);

        if (!user) {
            throw new Error('法号不存在');
        }

        if (user.password !== btoa(password)) {
            throw new Error('密码错误');
        }

        currentUser = user;
        Storage.setLocal('currentUser', user);

        await checkStreak();

        return user;
    }

    /**
     * 登出
     */
    function logout() {
        currentUser = null;
        Storage.removeLocal('currentUser');
    }

    /**
     * 获取当前用户
     */
    function getCurrentUser() {
        return currentUser;
    }

    /**
     * 检查是否登录
     */
    function isLoggedIn() {
        return currentUser !== null;
    }

    /**
     * 签到检查
     */
    async function checkStreak() {
        if (!currentUser) return;

        const today = new Date().toDateString();
        const lastCheckIn = currentUser.lastCheckIn ? new Date(currentUser.lastCheckIn).toDateString() : null;

        if (lastCheckIn === today) {
            return; // 今天已签到
        }

        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);

        if (lastCheckIn === yesterday.toDateString()) {
            // 连续签到
            currentUser.streak += 1;
        } else if (lastCheckIn !== today) {
            // 断签
            currentUser.streak = 1;
        }

        currentUser.lastCheckIn = new Date().toISOString();

        // 检查签到成就
        if (currentUser.streak === 7) {
            await unlockAchievement('streak_7');
        }
        if (currentUser.streak === 30) {
            await unlockAchievement('streak_30');
        }

        await saveUser();
    }

    /**
     * 增加功德
     */
    async function addMerit(amount, type, description = '') {
        if (!currentUser) return 0;

        currentUser.merit += amount;

        // 记录功德历史
        await Storage.add('merits', {
            userId: currentUser.id,
            amount,
            type,
            description
        });

        // 检查功德成就
        if (currentUser.merit >= 100 && !currentUser.achievements.includes('merit_100')) {
            await unlockAchievement('merit_100');
        }
        if (currentUser.merit >= 1000 && !currentUser.achievements.includes('merit_1000')) {
            await unlockAchievement('merit_1000');
        }

        await saveUser();

        return currentUser.merit;
    }

    /**
     * 获取功德值
     */
    function getMerit() {
        return currentUser ? currentUser.merit : 0;
    }

    /**
     * 解锁成就
     */
    async function unlockAchievement(achievementId) {
        if (!currentUser) return;
        if (currentUser.achievements.includes(achievementId)) return;

        currentUser.achievements.push(achievementId);
        await saveUser();

        // 触发成就解锁事件
        const event = new CustomEvent('achievementUnlocked', {
            detail: ACHIEVEMENTS[achievementId]
        });
        window.dispatchEvent(event);

        return ACHIEVEMENTS[achievementId];
    }

    /**
     * 获取所有成就
     */
    function getAchievements() {
        if (!currentUser) return [];
        return currentUser.achievements.map(id => ({
            id,
            ...ACHIEVEMENTS[id],
            unlocked: true
        }));
    }

    /**
     * 获取所有可用成就
     */
    function getAllAchievements() {
        return Object.entries(ACHIEVEMENTS).map(([id, data]) => ({
            id,
            ...data,
            unlocked: currentUser ? currentUser.achievements.includes(id) : false
        }));
    }

    /**
     * 更新头像
     */
    async function updateAvatar(avatar) {
        if (!currentUser) return;
        currentUser.avatar = avatar;
        await saveUser();
    }

    /**
     * 获取可用头像列表
     */
    function getAvatarOptions() {
        return AVATARS;
    }

    /**
     * 保存用户数据
     */
    async function saveUser() {
        if (!currentUser) return;
        await Storage.update('users', currentUser);
        Storage.setLocal('currentUser', currentUser);
    }

    /**
     * 获取功德历史
     */
    async function getMeritHistory() {
        if (!currentUser) return [];
        return await Storage.getByIndex('merits', 'userId', currentUser.id);
    }

    // 公开接口
    return {
        init,
        register,
        login,
        logout,
        getCurrentUser,
        isLoggedIn,
        addMerit,
        getMerit,
        unlockAchievement,
        getAchievements,
        getAllAchievements,
        updateAvatar,
        getAvatarOptions,
        getMeritHistory,
        ACHIEVEMENTS
    };
})();

// 导出
window.User = User;
