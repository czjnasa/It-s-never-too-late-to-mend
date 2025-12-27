/**
 * Soul Mend - 音效管理模块
 * 使用 Web Audio API 播放各种音效
 */

const Audio = (function () {
    let audioContext = null;
    let isMuted = false;
    let masterVolume = 0.6;
    let bgmSource = null;
    let bgmGain = null;

    // 音效配置 (使用合成音效，无需外部文件)
    const SOUNDS = {
        woodenFish: { type: 'knock', frequency: 200, duration: 0.3 },
        bell: { type: 'bell', frequency: 800, duration: 2 },
        chime: { type: 'chime', frequencies: [523, 659, 784], duration: 1 },
        water: { type: 'noise', duration: 0.5 },
        flame: { type: 'noise', duration: 0.2, filter: 'lowpass' },
        click: { type: 'click', frequency: 1000, duration: 0.05 },
        success: { type: 'chime', frequencies: [523, 659, 784, 1047], duration: 0.8 },
        merit: { type: 'bell', frequency: 1200, duration: 0.5 }
    };

    /**
     * 初始化音频上下文
     */
    function init() {
        try {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();

            // 恢复保存的设置
            const savedMuted = Storage.getLocal('audioMuted');
            const savedVolume = Storage.getLocal('audioVolume');

            if (savedMuted !== null) isMuted = savedMuted;
            if (savedVolume !== null) masterVolume = savedVolume;

        } catch (e) {
            console.warn('音频系统初始化失败:', e);
        }
    }

    /**
     * 确保音频上下文处于运行状态
     */
    function ensureAudioContext() {
        if (audioContext && audioContext.state === 'suspended') {
            audioContext.resume();
        }
    }

    /**
     * 播放敲击音效 (木鱼)
     */
    function playKnock(frequency = 200, duration = 0.3) {
        if (isMuted || !audioContext) return;
        ensureAudioContext();

        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(
            frequency * 0.5,
            audioContext.currentTime + duration
        );

        gainNode.gain.setValueAtTime(masterVolume * 0.8, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(
            0.01,
            audioContext.currentTime + duration
        );

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.start();
        oscillator.stop(audioContext.currentTime + duration);
    }

    /**
     * 播放钟声
     */
    function playBell(frequency = 800, duration = 2) {
        if (isMuted || !audioContext) return;
        ensureAudioContext();

        // 基础音
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        // 泛音
        const oscillator2 = audioContext.createOscillator();
        const gainNode2 = audioContext.createGain();

        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);

        oscillator2.type = 'sine';
        oscillator2.frequency.setValueAtTime(frequency * 2.4, audioContext.currentTime);

        // 衰减包络
        gainNode.gain.setValueAtTime(masterVolume * 0.5, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);

        gainNode2.gain.setValueAtTime(masterVolume * 0.2, audioContext.currentTime);
        gainNode2.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration * 0.7);

        oscillator.connect(gainNode);
        oscillator2.connect(gainNode2);
        gainNode.connect(audioContext.destination);
        gainNode2.connect(audioContext.destination);

        oscillator.start();
        oscillator2.start();
        oscillator.stop(audioContext.currentTime + duration);
        oscillator2.stop(audioContext.currentTime + duration);
    }

    /**
     * 播放和弦音效
     */
    function playChime(frequencies = [523, 659, 784], duration = 1) {
        if (isMuted || !audioContext) return;
        ensureAudioContext();

        frequencies.forEach((freq, index) => {
            setTimeout(() => {
                const oscillator = audioContext.createOscillator();
                const gainNode = audioContext.createGain();

                oscillator.type = 'sine';
                oscillator.frequency.setValueAtTime(freq, audioContext.currentTime);

                gainNode.gain.setValueAtTime(masterVolume * 0.3, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);

                oscillator.connect(gainNode);
                gainNode.connect(audioContext.destination);

                oscillator.start();
                oscillator.stop(audioContext.currentTime + duration);
            }, index * 100);
        });
    }

    /**
     * 播放白噪声 (流水等)
     */
    function playNoise(duration = 0.5, filterType = null) {
        if (isMuted || !audioContext) return;
        ensureAudioContext();

        const bufferSize = audioContext.sampleRate * duration;
        const buffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        const source = audioContext.createBufferSource();
        source.buffer = buffer;

        const gainNode = audioContext.createGain();
        gainNode.gain.setValueAtTime(masterVolume * 0.2, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);

        if (filterType) {
            const filter = audioContext.createBiquadFilter();
            filter.type = filterType;
            filter.frequency.value = 1000;
            source.connect(filter);
            filter.connect(gainNode);
        } else {
            source.connect(gainNode);
        }

        gainNode.connect(audioContext.destination);
        source.start();
    }

    /**
     * 播放点击音效
     */
    function playClick() {
        if (isMuted || !audioContext) return;
        ensureAudioContext();

        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(1000, audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(500, audioContext.currentTime + 0.05);

        gainNode.gain.setValueAtTime(masterVolume * 0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.05);

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.start();
        oscillator.stop(audioContext.currentTime + 0.05);
    }

    /**
     * 播放预定义音效
     */
    function play(soundName) {
        const sound = SOUNDS[soundName];
        if (!sound) return;

        switch (sound.type) {
            case 'knock':
                playKnock(sound.frequency, sound.duration);
                break;
            case 'bell':
                playBell(sound.frequency, sound.duration);
                break;
            case 'chime':
                playChime(sound.frequencies, sound.duration);
                break;
            case 'noise':
                playNoise(sound.duration, sound.filter);
                break;
            case 'click':
                playClick();
                break;
        }
    }

    /**
     * 播放背景音乐 (使用柔和的合成音)
     */
    function playBGM() {
        if (!audioContext) return;
        ensureAudioContext();

        if (bgmSource) stopBGM();

        // 创建简单的和弦进行作为背景音乐
        const chords = [
            [261.63, 329.63, 392.00], // C major
            [293.66, 369.99, 440.00], // D minor
            [329.63, 415.30, 493.88], // E minor
            [349.23, 440.00, 523.25]  // F major
        ];

        bgmGain = audioContext.createGain();
        bgmGain.gain.value = masterVolume * 0.1;
        bgmGain.connect(audioContext.destination);

        let chordIndex = 0;

        function playChord() {
            if (isMuted) return;

            const chord = chords[chordIndex];
            chord.forEach(freq => {
                const osc = audioContext.createOscillator();
                const gain = audioContext.createGain();

                osc.type = 'sine';
                osc.frequency.value = freq;

                gain.gain.setValueAtTime(0, audioContext.currentTime);
                gain.gain.linearRampToValueAtTime(0.1, audioContext.currentTime + 0.5);
                gain.gain.linearRampToValueAtTime(0, audioContext.currentTime + 4);

                osc.connect(gain);
                gain.connect(bgmGain);

                osc.start();
                osc.stop(audioContext.currentTime + 4);
            });

            chordIndex = (chordIndex + 1) % chords.length;
        }

        playChord();
        bgmSource = setInterval(playChord, 4000);
    }

    /**
     * 停止背景音乐
     */
    function stopBGM() {
        if (bgmSource) {
            clearInterval(bgmSource);
            bgmSource = null;
        }
    }

    /**
     * 设置静音
     */
    function setMuted(muted) {
        isMuted = muted;
        Storage.setLocal('audioMuted', muted);

        if (muted) {
            stopBGM();
        }
    }

    /**
     * 获取静音状态
     */
    function getMuted() {
        return isMuted;
    }

    /**
     * 设置音量
     */
    function setVolume(volume) {
        masterVolume = Math.max(0, Math.min(1, volume));
        Storage.setLocal('audioVolume', masterVolume);

        if (bgmGain) {
            bgmGain.gain.value = masterVolume * 0.1;
        }
    }

    /**
     * 获取音量
     */
    function getVolume() {
        return masterVolume;
    }

    /**
     * 切换静音
     */
    function toggleMute() {
        setMuted(!isMuted);
        return isMuted;
    }

    // 公开接口
    return {
        init,
        play,
        playKnock,
        playBell,
        playChime,
        playNoise,
        playClick,
        playBGM,
        stopBGM,
        setMuted,
        getMuted,
        setVolume,
        getVolume,
        toggleMute
    };
})();

// 导出
window.Audio = Audio;
