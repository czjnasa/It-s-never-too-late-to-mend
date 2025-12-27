/**
 * Soul Mend - 粒子动画系统
 * 使用 Canvas 创建各种视觉效果
 */

const Particles = (function () {
    let canvas = null;
    let ctx = null;
    let particles = [];
    let animationId = null;
    let isRunning = false;

    // 粒子类型配置
    const PARTICLE_TYPES = {
        lotus: {
            emoji: '🌸',
            size: { min: 15, max: 30 },
            speed: { x: 0.3, y: 0.5 },
            opacity: { min: 0.4, max: 0.9 },
            rotation: true
        },
        petal: {
            emoji: '🍃',
            size: { min: 12, max: 20 },
            speed: { x: 0.5, y: 0.8 },
            opacity: { min: 0.5, max: 1 },
            rotation: true
        },
        star: {
            emoji: '✨',
            size: { min: 10, max: 18 },
            speed: { x: 0.2, y: 0.3 },
            opacity: { min: 0.6, max: 1 },
            rotation: false
        },
        light: {
            type: 'circle',
            color: 'rgba(255, 215, 0, 0.6)',
            size: { min: 2, max: 6 },
            speed: { x: 0.1, y: -0.3 },
            opacity: { min: 0.3, max: 0.8 },
            glow: true
        },
        smoke: {
            type: 'circle',
            color: 'rgba(180, 180, 180, 0.4)',
            size: { min: 5, max: 15 },
            speed: { x: 0.2, y: -0.8 },
            opacity: { min: 0.2, max: 0.5 },
            grow: true
        }
    };

    /**
     * 粒子类
     */
    class Particle {
        constructor(type, x, y, options = {}) {
            const config = PARTICLE_TYPES[type] || PARTICLE_TYPES.lotus;

            this.type = type;
            this.config = config;
            this.x = x ?? Math.random() * canvas.width;
            this.y = y ?? -50;
            this.size = this.randomRange(config.size.min, config.size.max);
            this.originalSize = this.size;
            this.speedX = (Math.random() - 0.5) * config.speed.x * 2;
            this.speedY = config.speed.y + Math.random() * 0.3;
            this.opacity = this.randomRange(config.opacity.min, config.opacity.max);
            this.rotation = config.rotation ? Math.random() * 360 : 0;
            this.rotationSpeed = config.rotation ? (Math.random() - 0.5) * 2 : 0;
            this.life = options.life || 1;
            this.decay = options.decay || 0;

            // 特殊效果
            if (options.targetY) this.targetY = options.targetY;
            if (options.fadeOut) this.fadeOut = true;
        }

        randomRange(min, max) {
            return min + Math.random() * (max - min);
        }

        update() {
            this.x += this.speedX;
            this.y += this.speedY;
            this.rotation += this.rotationSpeed;

            // 生命衰减
            if (this.decay > 0) {
                this.life -= this.decay;
                this.opacity = this.config.opacity.max * this.life;
            }

            // 烟雾生长效果
            if (this.config.grow) {
                this.size += 0.1;
                this.opacity -= 0.005;
            }

            // 到达目标后消失
            if (this.targetY && this.y >= this.targetY) {
                this.fadeOut = true;
            }

            // 淡出效果
            if (this.fadeOut) {
                this.opacity -= 0.02;
            }

            // 边界处理：重置位置
            if (this.y > canvas.height + 50 || this.opacity <= 0) {
                return false; // 标记为移除
            }

            // 水平边界反弹
            if (this.x < -50) this.x = canvas.width + 50;
            if (this.x > canvas.width + 50) this.x = -50;

            return true; // 继续存活
        }

        draw() {
            ctx.save();
            ctx.globalAlpha = this.opacity;
            ctx.translate(this.x, this.y);
            ctx.rotate(this.rotation * Math.PI / 180);

            if (this.config.emoji) {
                // Emoji 粒子
                ctx.font = `${this.size}px Arial`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(this.config.emoji, 0, 0);
            } else if (this.config.type === 'circle') {
                // 圆形粒子
                ctx.beginPath();
                ctx.arc(0, 0, this.size, 0, Math.PI * 2);

                if (this.config.glow) {
                    // 发光效果
                    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, this.size * 2);
                    gradient.addColorStop(0, this.config.color);
                    gradient.addColorStop(1, 'transparent');
                    ctx.fillStyle = gradient;
                    ctx.arc(0, 0, this.size * 2, 0, Math.PI * 2);
                } else {
                    ctx.fillStyle = this.config.color;
                }

                ctx.fill();
            }

            ctx.restore();
        }
    }

    /**
     * 初始化 Canvas
     */
    function init(canvasElement) {
        canvas = canvasElement || document.getElementById('particles-canvas');
        if (!canvas) {
            canvas = document.createElement('canvas');
            canvas.id = 'particles-canvas';
            document.body.prepend(canvas);
        }

        ctx = canvas.getContext('2d');
        resize();

        window.addEventListener('resize', resize);
    }

    /**
     * 调整画布大小
     */
    function resize() {
        if (!canvas) return;
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }

    /**
     * 开始动画
     */
    function start() {
        if (isRunning) return;
        isRunning = true;
        animate();
    }

    /**
     * 停止动画
     */
    function stop() {
        isRunning = false;
        if (animationId) {
            cancelAnimationFrame(animationId);
            animationId = null;
        }
    }

    /**
     * 动画循环
     */
    function animate() {
        if (!isRunning) return;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // 更新和绘制粒子
        particles = particles.filter(particle => {
            const alive = particle.update();
            if (alive) particle.draw();
            return alive;
        });

        animationId = requestAnimationFrame(animate);
    }

    /**
     * 添加粒子
     */
    function add(type, x, y, options = {}) {
        const particle = new Particle(type, x, y, options);
        particles.push(particle);
        return particle;
    }

    /**
     * 添加多个粒子
     */
    function addMultiple(type, count, options = {}) {
        for (let i = 0; i < count; i++) {
            setTimeout(() => {
                add(type, options.x, options.y, options);
            }, i * (options.delay || 100));
        }
    }

    /**
     * 创建背景飘落效果
     */
    function createFallingEffect(type = 'lotus', density = 10) {
        // 定期生成新粒子
        setInterval(() => {
            if (particles.length < density * 5) {
                add(type);
            }
        }, 1000);

        // 初始粒子
        for (let i = 0; i < density; i++) {
            const particle = new Particle(type);
            particle.y = Math.random() * canvas.height;
            particles.push(particle);
        }
    }

    /**
     * 创建烟雾效果 (香火)
     */
    function createSmokeEffect(x, y, duration = 3000) {
        const interval = setInterval(() => {
            add('smoke', x + (Math.random() - 0.5) * 10, y);
        }, 100);

        setTimeout(() => clearInterval(interval), duration);
    }

    /**
     * 创建光点效果 (蜡烛)
     */
    function createLightEffect(x, y) {
        const interval = setInterval(() => {
            add('light', x + (Math.random() - 0.5) * 20, y, {
                decay: 0.01
            });
        }, 200);

        return interval; // 返回以便外部控制停止
    }

    /**
     * 创建庆祝效果 (功德增加)
     */
    function createCelebration(x, y) {
        for (let i = 0; i < 20; i++) {
            setTimeout(() => {
                add('star', x, y, {
                    decay: 0.02
                });
            }, i * 50);
        }
    }

    /**
     * 清除所有粒子
     */
    function clear() {
        particles = [];
    }

    /**
     * 获取粒子数量
     */
    function getCount() {
        return particles.length;
    }

    // 公开接口
    return {
        init,
        start,
        stop,
        add,
        addMultiple,
        createFallingEffect,
        createSmokeEffect,
        createLightEffect,
        createCelebration,
        clear,
        getCount,
        resize
    };
})();

// 导出
window.Particles = Particles;
